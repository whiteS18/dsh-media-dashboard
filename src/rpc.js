import { stat } from 'node:fs/promises'
import path from 'node:path'
import { generateAssetImages } from './image-gen.js'
import { callLlm, redactSecret, testModelConnection } from './llm.js'
import {
  buildAssetExtractionPrompts,
  buildBreakdownPrompts,
  buildScriptPrompts,
  buildScriptRevisePrompts,
  buildShotBreakdownPrompts,
  buildStyleDistillPrompts,
  ensureSkillFrontmatter,
  formatShotsToMarkdown,
  parseAssetPlanResponse,
  parseShotBreakdownResponse,
} from './prompts.js'
import {
  createMediaStorage,
  DEFAULT_BREAKDOWN_DIR,
  DEFAULT_PROJECTS_ROOT,
  DEFAULT_SKILLS_EXPORT_DIR,
  expandHomePath,
  guessVideoMimeType,
  sanitizeAsciiSlug,
} from './storage.js'

/** Authenticated browser-to-Host channel; payloads never carry saved API keys. */
export const RPC_CHANNEL = '/dsh-media-dashboard'

// 16 MiB accommodates chunked video payloads, multi-frame keyframe batches, and manual docs.
const MAX_BODY_BYTES = 16 * 1024 * 1024
const ENDPOINT_SEGMENT = /^[A-Za-z0-9_$.-]+$/

export function modelApiKeyRef(id) {
  return `DSH_MEDIA_WORKBENCH_MODEL_${String(id || '').replace(/[^A-Za-z0-9]+/g, '_').toUpperCase()}`
}

function unwrapVolatile(value, fallback) {
  if (value && typeof value === 'object' && typeof value.get === 'function') {
    try { return value.get() } catch { return fallback }
  }
  return value === undefined ? fallback : value
}

function rpcError(code, message, details = {}) {
  const error = new Error(message)
  error.code = code
  error.details = details
  return error
}

function requireObject(payload) {
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    throw rpcError('bad-request', '请求参数必须是对象。')
  }
  return payload
}

function optionalString(value, name, maxLength = 200000) {
  if (value === undefined || value === null || value === '') return ''
  if (typeof value !== 'string' || value.length > maxLength) {
    throw rpcError('bad-request', `请求参数 ${name} 无效。`)
  }
  return value
}

function requiredString(value, name, maxLength = 200000) {
  const result = optionalString(value, name, maxLength).trim()
  if (!result) throw rpcError('bad-request', `缺少请求参数 ${name}。`)
  return result
}

function ok(value) {
  return { ok: true, value }
}

function failure(error, secret = '') {
  const aborted = error?.name === 'AbortError' || error?.name === 'TimeoutError'
  const known = typeof error?.code === 'string'
  const rawMessage = aborted
    ? '请求已取消或超时。'
    : typeof error?.message === 'string' && error.message.trim()
      ? error.message.trim()
      : '媒体工作台后台处理失败，请重试。'
  const message = redactSecret(rawMessage, secret)
  return {
    ok: false,
    error: {
      code: aborted ? 'request-aborted' : known ? error.code : 'internal',
      message,
      details: {},
    },
  }
}

function endpointFromPath(pathname) {
  if (!pathname.startsWith(`${RPC_CHANNEL}/`)) return undefined
  const endpoint = pathname.slice(RPC_CHANNEL.length + 1)
  if (endpoint.split('/').some((segment) =>
    segment === '' || segment === '.' || segment === '..' || !ENDPOINT_SEGMENT.test(segment))) {
    return undefined
  }
  return endpoint
}

function sendJson(res, status, body) {
  if (res.writableEnded || res.headersSent) return
  const text = JSON.stringify(body)
  res.writeHead(status, {
    'content-type': 'application/json',
    'content-length': Buffer.byteLength(text),
    'cache-control': 'no-store',
  })
  res.end(text)
}

function readJsonBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    let settled = false
    const finish = (handler, value) => {
      if (settled) return
      settled = true
      handler(value)
    }
    req.on('data', (chunk) => {
      if (settled) return
      size += chunk.length
      if (size > maxBytes) {
        finish(reject, new Error('request body too large'))
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      if (settled) return
      try { finish(resolve, JSON.parse(Buffer.concat(chunks).toString('utf8'))) }
      catch (error) { finish(reject, error) }
    })
    req.on('error', (error) => finish(reject, error))
    req.on('aborted', () => finish(reject, new Error('request aborted')))
  })
}

async function serveRpc(req, res, connection, dispatch) {
  const admission = connection.admit(req)
  if ('rejection' in admission) {
    if (!res.writableEnded) {
      res.writeHead(admission.rejection)
      res.end(admission.rejection === 401 ? 'unauthorized' : 'forbidden')
    }
    return
  }

  let pathname
  try { pathname = new URL(req.url ?? '/', 'http://localhost').pathname }
  catch { pathname = '' }
  const endpoint = endpointFromPath(pathname)
  if (req.method !== 'POST' || endpoint === undefined) {
    if (!res.writableEnded) { res.writeHead(404); res.end('not found') }
    return
  }
  const mediaType = String(req.headers['content-type'] ?? '').split(';', 1)[0].trim().toLowerCase()
  if (mediaType !== 'application/json') {
    if (!res.writableEnded) { res.writeHead(415); res.end('content type must be application/json') }
    return
  }

  let message
  try { message = await readJsonBody(req, MAX_BODY_BYTES) }
  catch { if (!res.writableEnded) { res.writeHead(400); res.end('body is not JSON') }; return }

  const rpcId = typeof message?.rpcId === 'string' ? message.rpcId : 'invalid-request'
  const fail = (code, text, details = {}) => sendJson(res, 200, {
    type: 'server-response',
    rpcId,
    result: { ok: false, error: { code, message: text, details } },
  })
  if (message?.type !== 'client-request' || typeof message.method !== 'string') {
    return fail('gateway/bad-request', 'invalid client-request message', { issues: [] })
  }
  if (message.method !== endpoint) {
    return fail(
      'gateway/bad-request',
      `method ${JSON.stringify(message.method)} does not match endpoint ${JSON.stringify(endpoint)}`,
      { issues: [] },
    )
  }

  const controller = new AbortController()
  res.on('close', () => controller.abort())
  let result
  try {
    result = await dispatch(endpoint, message.payload, controller.signal, admission.peer)
  } catch (error) {
    result = failure(error)
  }
  sendJson(res, 200, { type: 'server-response', rpcId, result })
}

function findConfiguredModel(config, modelId) {
  const models = unwrapVolatile(config?.models, [])
  if (!Array.isArray(models)) return null
  return models.find((item) => item && item.id === modelId) || null
}

async function resolveModelWithKey(ctx, config, modelId, signal) {
  const model = findConfiguredModel(config, modelId)
  if (!model) {
    throw rpcError('model-not-found', '找不到所选模型，请先在「模型配置」中添加并保存模型。')
  }
  signal?.throwIfAborted()
  let apiKey = ''
  const credentials = ctx.get('credentials')
  if (credentials !== undefined) {
    const cred = await credentials.resolve(modelApiKeyRef(model.id))
    signal?.throwIfAborted()
    apiKey = typeof cred?.value === 'string' ? cred.value : ''
  }
  if (!apiKey && model.hasApiKey === true) {
    throw rpcError('missing-api-key', `模型「${model.name || model.modelName}」尚未保存可用 API Key，请前往模型配置重新保存。`)
  }
  return { model, apiKey }
}

export function registerMediaRpc(ctx, config = {}, deps = {}) {
  const storage = deps.storage || createMediaStorage({
    getProjectsRoot: () => unwrapVolatile(config?.projectsRootDir, DEFAULT_PROJECTS_ROOT),
    getDefaultBreakdownDir: () => unwrapVolatile(config?.defaultBreakdownDir, DEFAULT_BREAKDOWN_DIR),
    getSkillsExportDir: () => unwrapVolatile(config?.skillsExportDir, DEFAULT_SKILLS_EXPORT_DIR),
  })
  const llmRunner = deps.callLlm || callLlm
  const connectionTester = deps.testModelConnection || testModelConnection
  const imageRunner = deps.generateAssetImages || generateAssetImages

  const dispatch = async (endpoint, rawPayload, signal) => {
    let secretToRedact = ''
    try {
      const payload = requireObject(rawPayload)

      // ---- 1. Model Connectivity Test ----
      if (endpoint === 'testModel') {
        const modelId = requiredString(payload.modelId, 'modelId', 120)
        const { model, apiKey } = await resolveModelWithKey(ctx, config, modelId, signal)
        secretToRedact = apiKey
        return ok(await connectionTester({ model, apiKey, signal }))
      }

      // ---- 2. Projects ----
      if (endpoint === 'listProjects') {
        return ok(await storage.listProjects())
      }
      if (endpoint === 'createProject') {
        return ok(await storage.createProject(payload))
      }
      if (endpoint === 'updateProject') {
        const projectId = requiredString(payload.projectId, 'projectId', 120)
        return ok(await storage.updateProject(projectId, payload))
      }
      if (endpoint === 'deleteProject') {
        const projectId = requiredString(payload.projectId, 'projectId', 120)
        return ok(await storage.deleteProject(projectId, { deleteFiles: payload.deleteFiles === true }))
      }

      // ---- 3. Video Upload & Breakdown ----
      if (endpoint === 'uploadVideoInit') {
        const projectId = requiredString(payload.projectId, 'projectId', 120)
        const fileName = requiredString(payload.fileName, 'fileName', 300)
        const mimeType = optionalString(payload.mimeType, 'mimeType', 100)
        const totalBytes = Number(payload.totalBytes) || 0
        return ok(await storage.initVideoUpload({ projectId, fileName, mimeType, totalBytes }))
      }
      if (endpoint === 'uploadVideoChunk') {
        const uploadId = requiredString(payload.uploadId, 'uploadId', 120)
        const chunkBase64 = optionalString(payload.chunkBase64, 'chunkBase64', 10 * 1024 * 1024)
        return ok(await storage.appendVideoChunk({ uploadId, chunkBase64 }))
      }
      if (endpoint === 'uploadVideoComplete') {
        const uploadId = requiredString(payload.uploadId, 'uploadId', 120)
        return ok(await storage.completeVideoUpload({ uploadId }))
      }
      if (endpoint === 'uploadVideoCancel') {
        const uploadId = requiredString(payload.uploadId, 'uploadId', 120)
        return ok(await storage.cancelVideoUpload({ uploadId }))
      }
      if (endpoint === 'listBreakdowns') {
        const projectId = requiredString(payload.projectId, 'projectId', 120)
        return ok(await storage.listBreakdowns(projectId))
      }
      if (endpoint === 'saveBreakdown') {
        const projectId = requiredString(payload.projectId, 'projectId', 120)
        return ok(await storage.saveBreakdown({
          projectId,
          id: optionalString(payload.id, 'id', 120),
          title: optionalString(payload.title, 'title', 300),
          videoName: optionalString(payload.videoName, 'videoName', 300),
          videoPath: optionalString(payload.videoPath, 'videoPath', 1000),
          preset: optionalString(payload.preset, 'preset', 60) || 'film',
          modelId: optionalString(payload.modelId, 'modelId', 120),
          modelName: optionalString(payload.modelName, 'modelName', 200),
          outputDir: optionalString(payload.outputDir, 'outputDir', 1000),
          fileName: optionalString(payload.fileName, 'fileName', 300),
          content: optionalString(payload.content, 'content', 2 * 1024 * 1024),
        }))
      }
      if (endpoint === 'deleteBreakdown') {
        const projectId = requiredString(payload.projectId, 'projectId', 120)
        const breakdownId = requiredString(payload.breakdownId, 'breakdownId', 120)
        return ok(await storage.deleteBreakdown(projectId, breakdownId, { deleteFile: payload.deleteFile === true }))
      }
      if (endpoint === 'breakdownVideo') {
        const projectId = requiredString(payload.projectId, 'projectId', 120)
        const modelId = requiredString(payload.modelId, 'modelId', 120)
        await storage.resolveProject(projectId)
        const { model, apiKey } = await resolveModelWithKey(ctx, config, modelId, signal)
        secretToRedact = apiKey

        const uploadId = optionalString(payload.uploadId, 'uploadId', 120)
        const localVideoPathRaw = optionalString(payload.localVideoPath, 'localVideoPath', 1000)
        const rawFrames = Array.isArray(payload.frames) ? payload.frames.slice(0, 36) : []
        const frames = rawFrames
          .filter((f) => f && typeof f.dataUrl === 'string' && f.dataUrl.startsWith('data:image/'))
          .map((f) => ({ timestamp: String(f.timestamp || ''), dataUrl: f.dataUrl }))

        let video = null
        let videoName = optionalString(payload.videoName, 'videoName', 300)
        if (uploadId) {
          const uploaded = storage.getUploadedVideo(uploadId)
          if (!uploaded) throw rpcError('bad-request', '找不到已上传的视频文件，请重新上传。')
          video = { filePath: uploaded.filePath, mimeType: uploaded.mimeType }
          videoName = videoName || uploaded.fileName
        } else if (localVideoPathRaw) {
          const resolvedPath = expandHomePath(localVideoPathRaw)
          let info
          try { info = await stat(resolvedPath) } catch {
            throw rpcError('bad-request', `找不到本地视频文件：${resolvedPath}`)
          }
          if (!info.isFile()) throw rpcError('bad-request', '指定的视频路径不是有效文件。')
          video = { filePath: resolvedPath, mimeType: guessVideoMimeType(resolvedPath) }
          videoName = videoName || path.basename(resolvedPath)
        }

        if (!video && frames.length === 0) {
          throw rpcError('bad-request', '请先上传视频文件或填写本地视频路径。')
        }

        const preset = optionalString(payload.preset, 'preset', 60) || 'film'
        const customInstructions = optionalString(payload.customInstructions, 'customInstructions', 8000)
        const durationSec = Number(payload.durationSec) || 0
        const videoInputMode = optionalString(payload.videoInputMode, 'videoInputMode', 30) || 'auto'

        const { systemPrompt, userPrompt } = buildBreakdownPrompts({
          preset,
          videoName: videoName || '视频素材',
          durationSec,
          customInstructions,
          frameTimestamps: frames.map((f) => f.timestamp).filter(Boolean),
        })

        const llmRes = await llmRunner({
          model,
          apiKey,
          systemPrompt,
          userPrompt,
          video,
          frames,
          videoInputMode,
          temperature: 0.3,
          maxTokens: 8192,
          signal,
        })

        const saved = await storage.saveBreakdown({
          projectId,
          title: optionalString(payload.title, 'title', 300) || (videoName ? `${path.parse(videoName).name} 拉片` : '视频拉片'),
          videoName: videoName || '',
          videoPath: video?.filePath || '',
          preset,
          modelId: model.id,
          modelName: model.name || model.modelName,
          outputDir: optionalString(payload.outputDir, 'outputDir', 1000),
          fileName: optionalString(payload.fileName, 'fileName', 300),
          content: llmRes.text,
        })
        return ok(saved)
      }

      // ---- 4. Style Distillation / Skills ----
      if (endpoint === 'listSkills') {
        const projectId = requiredString(payload.projectId, 'projectId', 120)
        return ok(await storage.listSkills(projectId))
      }
      if (endpoint === 'distillStyle') {
        const projectId = requiredString(payload.projectId, 'projectId', 120)
        const modelId = requiredString(payload.modelId, 'modelId', 120)
        const skillName = requiredString(payload.skillName, 'skillName', 200)
        const focus = optionalString(payload.focus, 'focus', 4000)
        const exportToDsh = payload.exportToDsh === true
        const { model, apiKey } = await resolveModelWithKey(ctx, config, modelId, signal)
        secretToRedact = apiKey

        const breakdownIds = Array.isArray(payload.breakdownIds) ? payload.breakdownIds.map(String) : []
        const uploadedDocs = Array.isArray(payload.uploadedDocs) ? payload.uploadedDocs : []

        const docs = []
        if (breakdownIds.length > 0) {
          const allBreakdowns = await storage.listBreakdowns(projectId)
          const idSet = new Set(breakdownIds)
          for (const item of allBreakdowns.items) {
            if (idSet.has(item.id) && item.content) {
              docs.push({ title: item.title || item.videoName || '拉片文档', content: item.content })
            }
          }
        }
        for (const doc of uploadedDocs) {
          if (doc && typeof doc.content === 'string' && doc.content.trim()) {
            docs.push({
              title: String(doc.title || '手动上传文档').slice(0, 200),
              content: doc.content,
            })
          }
        }
        if (docs.length === 0) {
          throw rpcError('bad-request', '请至少选择一篇拉片文档，或手动上传参考文档。')
        }

        const { systemPrompt, userPrompt } = buildStyleDistillPrompts({ skillName, focus, documents: docs })
        const llmRes = await llmRunner({
          model,
          apiKey,
          systemPrompt,
          userPrompt,
          temperature: 0.4,
          maxTokens: 8192,
          signal,
        })

        const slug = sanitizeAsciiSlug(skillName, 'style-skill')
        const fullMarkdown = ensureSkillFrontmatter(llmRes.text, {
          slug,
          name: skillName,
          sourceCount: docs.length,
        })

        const saved = await storage.saveSkill({
          projectId,
          name: skillName,
          focus,
          modelId: model.id,
          modelName: model.name || model.modelName,
          sourceTitles: docs.map((d) => d.title),
          content: fullMarkdown,
          exportToDsh,
        })
        return ok(saved)
      }
      if (endpoint === 'saveSkill') {
        const projectId = requiredString(payload.projectId, 'projectId', 120)
        const name = requiredString(payload.name, 'name', 200)
        const content = optionalString(payload.content, 'content', 2 * 1024 * 1024)
        const slug = sanitizeAsciiSlug(name, 'style-skill')
        const fullMarkdown = ensureSkillFrontmatter(content, { slug, name })
        return ok(await storage.saveSkill({
          projectId,
          id: optionalString(payload.id, 'id', 120),
          name,
          description: optionalString(payload.description, 'description', 500),
          focus: optionalString(payload.focus, 'focus', 4000),
          content: fullMarkdown,
          exportToDsh: payload.exportToDsh === true,
        }))
      }
      if (endpoint === 'deleteSkill') {
        const projectId = requiredString(payload.projectId, 'projectId', 120)
        const skillId = requiredString(payload.skillId, 'skillId', 120)
        return ok(await storage.deleteSkill(projectId, skillId))
      }

      // ---- 5. Script Creation ----
      if (endpoint === 'listScripts') {
        const projectId = requiredString(payload.projectId, 'projectId', 120)
        return ok(await storage.listScripts(projectId))
      }
      if (endpoint === 'generateScript') {
        const projectId = requiredString(payload.projectId, 'projectId', 120)
        const modelId = requiredString(payload.modelId, 'modelId', 120)
        const concept = requiredString(payload.concept, 'concept', 20000)
        const title = optionalString(payload.title, 'title', 200).trim()
        const skillId = optionalString(payload.skillId, 'skillId', 200)
        const targetDuration = optionalString(payload.targetDuration, 'targetDuration', 200)
        const charactersHint = optionalString(payload.charactersHint, 'charactersHint', 4000)
        const extraRequirements = optionalString(payload.extraRequirements, 'extraRequirements', 4000)

        const project = await storage.resolveProject(projectId)
        const skill = skillId ? await storage.getSkillById(projectId, skillId) : null
        const { model, apiKey } = await resolveModelWithKey(ctx, config, modelId, signal)
        secretToRedact = apiKey

        const { systemPrompt, userPrompt } = buildScriptPrompts({
          project,
          skill,
          title,
          concept,
          targetDuration,
          charactersHint,
          extraRequirements,
        })
        const llmRes = await llmRunner({
          model,
          apiKey,
          systemPrompt,
          userPrompt,
          temperature: 0.7,
          maxTokens: 8192,
          signal,
        })

        const headingMatch = llmRes.text.match(/^#\s+《?([^》\n]+)》?/m)
        const resolvedTitle = title || headingMatch?.[1]?.trim() || `${project.name} 剧本`

        return ok(await storage.saveScript({
          projectId,
          title: resolvedTitle,
          concept,
          skillId: skill?.id || '',
          skillName: skill?.name || '',
          targetDuration,
          modelId: model.id,
          modelName: model.name || model.modelName,
          content: llmRes.text,
        }))
      }
      if (endpoint === 'reviseScript') {
        const projectId = requiredString(payload.projectId, 'projectId', 120)
        const scriptId = requiredString(payload.scriptId, 'scriptId', 120)
        const modelId = requiredString(payload.modelId, 'modelId', 120)
        const feedback = requiredString(payload.feedback, 'feedback', 8000)

        const scriptsData = await storage.listScripts(projectId)
        const script = scriptsData.items.find((s) => s.id === scriptId)
        if (!script) throw rpcError('not-found', '找不到目标剧本。')
        const skill = script.skillId ? await storage.getSkillById(projectId, script.skillId) : null
        const { model, apiKey } = await resolveModelWithKey(ctx, config, modelId, signal)
        secretToRedact = apiKey

        const { systemPrompt, userPrompt } = buildScriptRevisePrompts({
          scriptContent: script.content,
          skill,
          feedback,
        })
        const llmRes = await llmRunner({
          model,
          apiKey,
          systemPrompt,
          userPrompt,
          temperature: 0.6,
          maxTokens: 8192,
          signal,
        })
        return ok(await storage.saveScript({
          projectId,
          id: script.id,
          title: script.title,
          concept: script.concept,
          skillId: script.skillId,
          skillName: script.skillName,
          targetDuration: script.targetDuration,
          modelId: model.id,
          modelName: model.name || model.modelName,
          content: llmRes.text,
        }))
      }
      if (endpoint === 'saveScript') {
        const projectId = requiredString(payload.projectId, 'projectId', 120)
        return ok(await storage.saveScript({
          projectId,
          id: optionalString(payload.id, 'id', 120),
          title: optionalString(payload.title, 'title', 200),
          concept: optionalString(payload.concept, 'concept', 20000),
          skillId: optionalString(payload.skillId, 'skillId', 200),
          skillName: optionalString(payload.skillName, 'skillName', 200),
          targetDuration: optionalString(payload.targetDuration, 'targetDuration', 200),
          content: optionalString(payload.content, 'content', 2 * 1024 * 1024),
        }))
      }
      if (endpoint === 'deleteScript') {
        const projectId = requiredString(payload.projectId, 'projectId', 120)
        const scriptId = requiredString(payload.scriptId, 'scriptId', 120)
        return ok(await storage.deleteScript(projectId, scriptId))
      }

      // ---- 6. Shot Breakdown / Storyboard ----
      if (endpoint === 'listStoryboards') {
        const projectId = requiredString(payload.projectId, 'projectId', 120)
        return ok(await storage.listStoryboards(projectId))
      }
      if (endpoint === 'generateStoryboard') {
        const projectId = requiredString(payload.projectId, 'projectId', 120)
        const modelId = requiredString(payload.modelId, 'modelId', 120)
        const project = await storage.resolveProject(projectId)
        const { model, apiKey } = await resolveModelWithKey(ctx, config, modelId, signal)
        secretToRedact = apiKey

        const scriptId = optionalString(payload.scriptId, 'scriptId', 120)
        let script = null
        if (scriptId) {
          const allScripts = await storage.listScripts(projectId)
          script = allScripts.items.find((s) => s.id === scriptId) || null
        }
        const customScriptContent = optionalString(payload.scriptContent, 'scriptContent', 2 * 1024 * 1024)
        const effectiveScript = script || (customScriptContent.trim()
          ? { id: '', title: optionalString(payload.scriptTitle, 'scriptTitle', 200) || '自定义剧本', content: customScriptContent }
          : null)
        if (!effectiveScript || !effectiveScript.content.trim()) {
          throw rpcError('bad-request', '请先选择一篇剧本，或输入需要拆分的剧本内容。')
        }

        const skillId = optionalString(payload.skillId, 'skillId', 200) || script?.skillId || ''
        const skill = skillId ? await storage.getSkillById(projectId, skillId) : null
        const granularity = optionalString(payload.granularity, 'granularity', 40) || 'standard'
        const extraRequirements = optionalString(payload.extraRequirements, 'extraRequirements', 4000)

        const { systemPrompt, userPrompt } = buildShotBreakdownPrompts({
          project,
          script: effectiveScript,
          skill,
          granularity,
          extraRequirements,
        })
        const llmRes = await llmRunner({
          model,
          apiKey,
          systemPrompt,
          userPrompt,
          temperature: 0.35,
          maxTokens: 12000,
          signal,
        })

        const parsed = parseShotBreakdownResponse(llmRes.text)
        const title = optionalString(payload.title, 'title', 200).trim() || `${effectiveScript.title} · 镜头拆分`
        const markdown = parsed.shots.length > 0
          ? formatShotsToMarkdown({ title, summary: parsed.summary, shots: parsed.shots })
          : parsed.markdown

        return ok(await storage.saveStoryboard({
          projectId,
          title,
          scriptId: script?.id || '',
          scriptTitle: effectiveScript.title,
          skillId: skill?.id || '',
          skillName: skill?.name || '',
          granularity,
          modelId: model.id,
          modelName: model.name || model.modelName,
          summary: parsed.summary,
          shots: parsed.shots,
          markdown,
        }))
      }
      if (endpoint === 'saveStoryboard') {
        const projectId = requiredString(payload.projectId, 'projectId', 120)
        const title = optionalString(payload.title, 'title', 200)
        const summary = optionalString(payload.summary, 'summary', 20000)
        const shots = Array.isArray(payload.shots) ? payload.shots : []
        const markdown = optionalString(payload.markdown, 'markdown', 2 * 1024 * 1024)
          || formatShotsToMarkdown({ title, summary, shots })
        return ok(await storage.saveStoryboard({
          projectId,
          id: optionalString(payload.id, 'id', 120),
          title,
          scriptId: optionalString(payload.scriptId, 'scriptId', 120),
          scriptTitle: optionalString(payload.scriptTitle, 'scriptTitle', 200),
          summary,
          shots,
          markdown,
        }))
      }
      if (endpoint === 'deleteStoryboard') {
        const projectId = requiredString(payload.projectId, 'projectId', 120)
        const storyboardId = requiredString(payload.storyboardId, 'storyboardId', 120)
        return ok(await storage.deleteStoryboard(projectId, storyboardId))
      }

      // ---- 7. Visual Assets ----
      if (endpoint === 'listAssets') {
        const projectId = requiredString(payload.projectId, 'projectId', 120)
        return ok(await storage.listAssets(projectId))
      }
      if (endpoint === 'extractAssets') {
        const projectId = requiredString(payload.projectId, 'projectId', 120)
        const modelId = requiredString(payload.modelId, 'modelId', 120)
        const project = await storage.resolveProject(projectId)
        const { model, apiKey } = await resolveModelWithKey(ctx, config, modelId, signal)
        secretToRedact = apiKey

        const scriptId = optionalString(payload.scriptId, 'scriptId', 120)
        const storyboardId = optionalString(payload.storyboardId, 'storyboardId', 120)
        const skillId = optionalString(payload.skillId, 'skillId', 200)

        let script = null
        if (scriptId) {
          const allScripts = await storage.listScripts(projectId)
          script = allScripts.items.find((s) => s.id === scriptId) || null
        }
        let storyboard = null
        if (storyboardId) {
          const allStoryboards = await storage.listStoryboards(projectId)
          storyboard = allStoryboards.items.find((sb) => sb.id === storyboardId) || null
        }
        if (!script && !storyboard) {
          throw rpcError('bad-request', '请至少选择一篇剧本或一份镜头拆分作为资产提取依据。')
        }

        const effectiveSkillId = skillId || storyboard?.skillId || script?.skillId || ''
        const skill = effectiveSkillId ? await storage.getSkillById(projectId, effectiveSkillId) : null
        const categories = Array.isArray(payload.categories) && payload.categories.length > 0
          ? payload.categories.map(String)
          : ['character', 'turnaround', 'prop', 'scene']
        const extraRequirements = optionalString(payload.extraRequirements, 'extraRequirements', 4000)

        const { systemPrompt, userPrompt } = buildAssetExtractionPrompts({
          project,
          script,
          storyboard,
          skill,
          categories,
          extraRequirements,
        })
        const llmRes = await llmRunner({
          model,
          apiKey,
          systemPrompt,
          userPrompt,
          temperature: 0.4,
          maxTokens: 12000,
          signal,
        })

        const plan = parseAssetPlanResponse(llmRes.text, project.aspectRatio)
        if (plan.assets.length === 0) {
          throw rpcError('parse-failed', '模型未能解析出有效资产条目，请检查模型返回或重试。')
        }
        const items = await storage.upsertAssets(
          projectId,
          plan.assets.map((asset) => ({
            ...asset,
            scriptId: script?.id || '',
            storyboardId: storyboard?.id || '',
          })),
          { replace: payload.replace === true },
        )
        return ok({
          artDirection: plan.artDirection,
          addedCount: plan.assets.length,
          items,
        })
      }
      if (endpoint === 'saveAsset') {
        const projectId = requiredString(payload.projectId, 'projectId', 120)
        const asset = requireObject(payload.asset)
        const items = await storage.upsertAssets(projectId, [asset])
        return ok({ items })
      }
      if (endpoint === 'deleteAsset') {
        const projectId = requiredString(payload.projectId, 'projectId', 120)
        const assetId = requiredString(payload.assetId, 'assetId', 120)
        return ok(await storage.deleteAsset(projectId, assetId, { deleteFiles: payload.deleteFiles !== false }))
      }
      if (endpoint === 'generateAssetImage') {
        const projectId = requiredString(payload.projectId, 'projectId', 120)
        const assetId = requiredString(payload.assetId, 'assetId', 120)
        const modelId = requiredString(payload.modelId, 'modelId', 120)
        const { model, apiKey } = await resolveModelWithKey(ctx, config, modelId, signal)
        secretToRedact = apiKey

        const assetsData = await storage.listAssets(projectId)
        const asset = assetsData.items.find((a) => a.id === assetId)
        if (!asset) throw rpcError('not-found', '找不到目标资产项。')

        const prompt = optionalString(payload.prompt, 'prompt', 16000).trim() || asset.prompt
        const negativePrompt = optionalString(payload.negativePrompt, 'negativePrompt', 4000).trim() || asset.negativePrompt || ''
        if (!prompt) throw rpcError('bad-request', '该资产缺少绘图提示词（Prompt），请先填写。')

        const references = []
        if (Array.isArray(payload.referenceAssetPaths)) {
          for (const refPath of payload.referenceAssetPaths.slice(0, 5)) {
            if (typeof refPath !== 'string' || !refPath.trim()) continue
            const img = await storage.readAssetImage(projectId, refPath)
            references.push(`data:${img.mediaType};base64,${img.dataBase64}`)
          }
        }
        if (Array.isArray(payload.referenceDataUrls)) {
          for (const dataUrl of payload.referenceDataUrls) {
            if (references.length >= 5) break
            if (typeof dataUrl === 'string' && dataUrl.startsWith('data:image/')) {
              references.push(dataUrl)
            }
          }
        }

        const images = await imageRunner({
          model,
          apiKey,
          prompt,
          negativePrompt,
          size: optionalString(payload.size, 'size', 40) || 'auto',
          quality: optionalString(payload.quality, 'quality', 40) || 'auto',
          aspectRatio: optionalString(payload.aspectRatio, 'aspectRatio', 20) || asset.aspectRatio || '1:1',
          references,
          signal,
        })

        const saved = await storage.saveGeneratedAssetImages({
          projectId,
          assetId,
          images,
          modelId: model.id,
          modelName: model.name || model.modelName,
          promptUsed: prompt,
        })
        return ok({
          asset: saved.asset,
          saved: saved.saved,
          previewDataUrl: images[0]
            ? `data:${images[0].mime};base64,${images[0].data.toString('base64')}`
            : '',
        })
      }
      if (endpoint === 'readAssetImage') {
        const projectId = requiredString(payload.projectId, 'projectId', 120)
        const filePath = requiredString(payload.filePath, 'filePath', 1000)
        return ok(await storage.readAssetImage(projectId, filePath))
      }

      throw rpcError('bad-request', '不支持的媒体工作台请求。')
    } catch (error) {
      return failure(error, secretToRedact)
    }
  }

  ctx.inject(['connection', 'webServer'], (scoped) => {
    const connection = scoped.get('connection')
    const webServer = scoped.get('webServer')
    if (typeof connection?.admit !== 'function' || typeof webServer?.register !== 'function') return
    scoped.effect(() => webServer.register({
      kind: 'prefix',
      path: RPC_CHANNEL,
      handler: (req, res) => serveRpc(req, res, connection, dispatch),
    }), 'media-workbench: RPC prefix route')
  })

  return { dispatch, storage }
}
