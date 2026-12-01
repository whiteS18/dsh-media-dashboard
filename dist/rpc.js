import crypto from 'node:crypto'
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
const MAX_BREAKDOWN_JOBS_HISTORY = 50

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
  const jobs = new Map()

  const serializeJob = (job) => ({
    id: job.id,
    type: job.type,
    subtype: job.subtype || '',
    projectId: job.projectId,
    title: job.title,
    videoName: job.videoName || '',
    preset: job.preset || '',
    modelId: job.modelId || '',
    modelName: job.modelName || '',
    meta: job.meta || {},
    status: job.status,
    stage: job.stage,
    stageMessage: job.stageMessage,
    createdAt: job.createdAt,
    startedAt: job.startedAt,
    updatedAt: job.updatedAt,
    finishedAt: job.finishedAt,
    result: job.result,
    error: job.error,
  })

  const pruneJobs = () => {
    const finished = []
    for (const job of jobs.values()) {
      if (job.status !== 'running') finished.push(job)
    }
    if (finished.length <= MAX_BREAKDOWN_JOBS_HISTORY) return
    finished.sort((a, b) => String(a.finishedAt || a.updatedAt || a.createdAt).localeCompare(String(b.finishedAt || b.updatedAt || b.createdAt)))
    const toRemove = finished.length - MAX_BREAKDOWN_JOBS_HISTORY
    for (let i = 0; i < toRemove; i += 1) {
      jobs.delete(finished[i].id)
    }
  }

  const cancelAllRunningJobs = () => {
    const now = new Date().toISOString()
    for (const job of jobs.values()) {
      if (job.status === 'running') {
        job.status = 'cancelled'
        job.stage = 'cancelled'
        job.stageMessage = '服务已停止，任务已取消。'
        job.finishedAt = now
        job.updatedAt = now
        job.controller?.abort()
        job.controller = null
      }
    }
  }

  const launchBackgroundJob = ({
    type,
    subtype = '',
    projectId,
    title,
    modelId = '',
    modelName = '',
    preset = '',
    videoName = '',
    meta = {},
    initialStage = 'preparing',
    initialMessage = '后台任务已启动，正在准备调用模型…',
    successMessage = '后台任务已完成。',
    failMessage = '后台任务执行失败。',
    secret = '',
    run,
  }) => {
    const now = new Date().toISOString()
    const jobController = new AbortController()
    const job = {
      id: crypto.randomUUID(),
      type,
      subtype,
      projectId,
      title,
      videoName,
      preset,
      modelId,
      modelName,
      meta: { ...meta },
      status: 'running',
      stage: initialStage,
      stageMessage: initialMessage,
      createdAt: now,
      startedAt: now,
      updatedAt: now,
      finishedAt: '',
      result: null,
      error: '',
      controller: jobController,
    }
    jobs.set(job.id, job)

    void (async () => {
      try {
        const updateStage = (stage, stageMessage, metaPatch) => {
          if (job.status !== 'running') return
          if (stage) job.stage = String(stage)
          if (stageMessage) job.stageMessage = String(stageMessage)
          if (metaPatch && typeof metaPatch === 'object') {
            job.meta = { ...job.meta, ...metaPatch }
          }
          job.updatedAt = new Date().toISOString()
        }
        const outcome = await run({ signal: jobController.signal, updateStage })
        if (job.status === 'running') {
          const doneAt = new Date().toISOString()
          job.status = 'completed'
          job.stage = 'completed'
          job.stageMessage = outcome?.stageMessage || successMessage
          job.finishedAt = doneAt
          job.updatedAt = doneAt
          job.result = outcome?.result !== undefined ? outcome.result : (outcome ?? null)
          if (outcome?.meta && typeof outcome.meta === 'object') {
            job.meta = { ...job.meta, ...outcome.meta }
          }
        }
      } catch (error) {
        if (job.status === 'running') {
          const failAt = new Date().toISOString()
          const aborted = jobController.signal.aborted || error?.name === 'AbortError' || error?.name === 'TimeoutError'
          job.status = aborted ? 'cancelled' : 'failed'
          job.stage = aborted ? 'cancelled' : 'failed'
          job.stageMessage = aborted ? '任务已取消。' : failMessage
          job.error = aborted
            ? ''
            : redactSecret(
                typeof error?.message === 'string' && error.message.trim()
                  ? error.message.trim()
                  : '媒体工作台后台处理失败，请重试。',
                secret,
              )
          job.finishedAt = failAt
          job.updatedAt = failAt
        }
      } finally {
        job.controller = null
        pruneJobs()
      }
    })()

    return serializeJob(job)
  }

  const listJobsMatching = ({ projectId = '', type = '' } = {}) => {
    const list = []
    for (const job of jobs.values()) {
      if (projectId && job.projectId !== projectId) continue
      if (type && job.type !== type) continue
      list.push(serializeJob(job))
    }
    list.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
    return list
  }

  const cancelJobById = (jobId) => {
    const job = jobs.get(jobId)
    if (!job) throw rpcError('not-found', '找不到对应的后台任务。')
    if (job.status === 'running') {
      const now = new Date().toISOString()
      job.status = 'cancelled'
      job.stage = 'cancelled'
      job.stageMessage = '任务已取消。'
      job.finishedAt = now
      job.updatedAt = now
      job.controller?.abort()
      job.controller = null
      pruneJobs()
    }
    return serializeJob(job)
  }

  const dismissJobsMatching = ({ jobId = '', projectId = '', type = '' } = {}) => {
    let removedCount = 0
    if (jobId) {
      const job = jobs.get(jobId)
      if (!job) return { removedCount: 0 }
      if (job.status === 'running') {
        throw rpcError('bad-request', '任务仍在运行中，请先取消后再移除。')
      }
      jobs.delete(jobId)
      return { removedCount: 1 }
    }
    for (const [id, job] of jobs.entries()) {
      if (job.status === 'running') continue
      if (projectId && job.projectId !== projectId) continue
      if (type && job.type !== type) continue
      jobs.delete(id)
      removedCount += 1
    }
    return { removedCount }
  }

  const prepareBreakdownTask = async (payload, signal) => {
    const projectId = requiredString(payload.projectId, 'projectId', 120)
    const modelId = requiredString(payload.modelId, 'modelId', 120)
    await storage.resolveProject(projectId)
    const { model, apiKey } = await resolveModelWithKey(ctx, config, modelId, signal)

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
    const title = optionalString(payload.title, 'title', 300) || (videoName ? `${path.parse(videoName).name} 拉片` : '视频拉片')
    const outputDir = optionalString(payload.outputDir, 'outputDir', 1000)
    const fileName = optionalString(payload.fileName, 'fileName', 300)

    return {
      projectId,
      model,
      apiKey,
      video,
      frames,
      videoName,
      durationSec,
      preset,
      videoInputMode,
      customInstructions,
      title,
      outputDir,
      fileName,
    }
  }

  const executeBreakdownTask = async (task, { signal, onStage } = {}) => {
    const { systemPrompt, userPrompt } = buildBreakdownPrompts({
      preset: task.preset,
      videoName: task.videoName || '视频素材',
      durationSec: task.durationSec,
      customInstructions: task.customInstructions,
      frameTimestamps: task.frames.map((f) => f.timestamp).filter(Boolean),
    })

    const llmRes = await llmRunner({
      model: task.model,
      apiKey: task.apiKey,
      systemPrompt,
      userPrompt,
      video: task.video,
      frames: task.frames,
      videoInputMode: task.videoInputMode,
      temperature: 0.3,
      maxTokens: 8192,
      signal,
      onStage,
    })

    signal?.throwIfAborted?.()
    onStage?.('saving', '正在保存拉片 Markdown 至本地目录…')
    return storage.saveBreakdown({
      projectId: task.projectId,
      title: task.title,
      videoName: task.videoName || '',
      videoPath: task.video?.filePath || '',
      preset: task.preset,
      modelId: task.model.id,
      modelName: task.model.name || task.model.modelName,
      outputDir: task.outputDir,
      fileName: task.fileName,
      content: llmRes.text,
    })
  }

  const prepareStyleTask = async (payload, signal) => {
    const projectId = requiredString(payload.projectId, 'projectId', 120)
    const modelId = requiredString(payload.modelId, 'modelId', 120)
    const skillName = requiredString(payload.skillName, 'skillName', 200)
    const focus = optionalString(payload.focus, 'focus', 4000)
    const exportToDsh = payload.exportToDsh === true
    const { model, apiKey } = await resolveModelWithKey(ctx, config, modelId, signal)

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

    return { projectId, model, apiKey, skillName, focus, exportToDsh, docs }
  }

  const executeStyleTask = async (task, { signal, onStage } = {}) => {
    const { systemPrompt, userPrompt } = buildStyleDistillPrompts({
      skillName: task.skillName,
      focus: task.focus,
      documents: task.docs,
    })
    const llmRes = await llmRunner({
      model: task.model,
      apiKey: task.apiKey,
      systemPrompt,
      userPrompt,
      temperature: 0.4,
      maxTokens: 8192,
      signal,
      onStage,
    })
    signal?.throwIfAborted?.()
    onStage?.('saving', '正在保存风格 Skill 文档…')
    const slug = sanitizeAsciiSlug(task.skillName, 'style-skill')
    const fullMarkdown = ensureSkillFrontmatter(llmRes.text, {
      slug,
      name: task.skillName,
      sourceCount: task.docs.length,
    })
    return storage.saveSkill({
      projectId: task.projectId,
      name: task.skillName,
      focus: task.focus,
      modelId: task.model.id,
      modelName: task.model.name || task.model.modelName,
      sourceTitles: task.docs.map((d) => d.title),
      content: fullMarkdown,
      exportToDsh: task.exportToDsh,
    })
  }

  const prepareScriptTask = async (payload, signal) => {
    const projectId = requiredString(payload.projectId, 'projectId', 120)
    const modelId = requiredString(payload.modelId, 'modelId', 120)
    const autoMode = payload.autoMode === true
    const concept = optionalString(payload.concept, 'concept', 20000).trim()
    if (!autoMode && !concept) throw rpcError('bad-request', '缺少请求参数 concept。')
    const title = optionalString(payload.title, 'title', 200).trim()
    const skillId = optionalString(payload.skillId, 'skillId', 200)
    const targetDuration = optionalString(payload.targetDuration, 'targetDuration', 200)
    const charactersHint = optionalString(payload.charactersHint, 'charactersHint', 4000)
    const extraRequirements = optionalString(payload.extraRequirements, 'extraRequirements', 4000)

    const project = await storage.resolveProject(projectId)
    const skill = skillId ? await storage.getSkillById(projectId, skillId) : null
    const { model, apiKey } = await resolveModelWithKey(ctx, config, modelId, signal)
    return { projectId, project, skill, model, apiKey, autoMode, title, concept, targetDuration, charactersHint, extraRequirements }
  }

  const executeScriptTask = async (task, { signal, onStage } = {}) => {
    const { systemPrompt, userPrompt } = buildScriptPrompts({
      project: task.project,
      skill: task.skill,
      title: task.title,
      concept: task.concept,
      targetDuration: task.targetDuration,
      charactersHint: task.charactersHint,
      extraRequirements: task.extraRequirements,
      autoMode: task.autoMode,
    })
    const llmRes = await llmRunner({
      model: task.model,
      apiKey: task.apiKey,
      systemPrompt,
      userPrompt,
      temperature: 0.7,
      maxTokens: 8192,
      signal,
      onStage,
    })
    signal?.throwIfAborted?.()
    onStage?.('saving', '正在保存剧本至本地项目…')
    const headingMatch = llmRes.text.match(/^#\s+《?([^》\n]+)》?/m)
    const resolvedTitle = task.title || headingMatch?.[1]?.trim() || `${task.project.name} 剧本`
    return storage.saveScript({
      projectId: task.projectId,
      title: resolvedTitle,
      concept: task.concept,
      skillId: task.skill?.id || '',
      skillName: task.skill?.name || '',
      targetDuration: task.targetDuration,
      modelId: task.model.id,
      modelName: task.model.name || task.model.modelName,
      content: llmRes.text,
    })
  }

  const prepareReviseScriptTask = async (payload, signal) => {
    const projectId = requiredString(payload.projectId, 'projectId', 120)
    const scriptId = requiredString(payload.scriptId, 'scriptId', 120)
    const modelId = requiredString(payload.modelId, 'modelId', 120)
    const feedback = requiredString(payload.feedback, 'feedback', 8000)

    const scriptsData = await storage.listScripts(projectId)
    const script = scriptsData.items.find((s) => s.id === scriptId)
    if (!script) throw rpcError('not-found', '找不到目标剧本。')
    const skill = script.skillId ? await storage.getSkillById(projectId, script.skillId) : null
    const { model, apiKey } = await resolveModelWithKey(ctx, config, modelId, signal)
    return { projectId, script, skill, model, apiKey, feedback }
  }

  const executeReviseScriptTask = async (task, { signal, onStage } = {}) => {
    const { systemPrompt, userPrompt } = buildScriptRevisePrompts({
      scriptContent: task.script.content,
      skill: task.skill,
      feedback: task.feedback,
    })
    const llmRes = await llmRunner({
      model: task.model,
      apiKey: task.apiKey,
      systemPrompt,
      userPrompt,
      temperature: 0.6,
      maxTokens: 8192,
      signal,
      onStage,
    })
    signal?.throwIfAborted?.()
    onStage?.('saving', '正在保存润色后的剧本…')
    return storage.saveScript({
      projectId: task.projectId,
      id: task.script.id,
      title: task.script.title,
      concept: task.script.concept,
      skillId: task.script.skillId,
      skillName: task.script.skillName,
      targetDuration: task.script.targetDuration,
      modelId: task.model.id,
      modelName: task.model.name || task.model.modelName,
      content: llmRes.text,
    })
  }

  const prepareStoryboardTask = async (payload, signal) => {
    const projectId = requiredString(payload.projectId, 'projectId', 120)
    const modelId = requiredString(payload.modelId, 'modelId', 120)
    const project = await storage.resolveProject(projectId)
    const { model, apiKey } = await resolveModelWithKey(ctx, config, modelId, signal)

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
    const title = optionalString(payload.title, 'title', 200).trim() || `${effectiveScript.title} · 镜头拆分`

    return { projectId, project, model, apiKey, script, effectiveScript, skill, granularity, extraRequirements, title }
  }

  const executeStoryboardTask = async (task, { signal, onStage } = {}) => {
    const { systemPrompt, userPrompt } = buildShotBreakdownPrompts({
      project: task.project,
      script: task.effectiveScript,
      skill: task.skill,
      granularity: task.granularity,
      extraRequirements: task.extraRequirements,
    })
    const llmRes = await llmRunner({
      model: task.model,
      apiKey: task.apiKey,
      systemPrompt,
      userPrompt,
      temperature: 0.35,
      maxTokens: 12000,
      signal,
      onStage,
    })
    signal?.throwIfAborted?.()
    onStage?.('saving', '正在解析分镜表并保存至本地…')
    const parsed = parseShotBreakdownResponse(llmRes.text)
    const markdown = parsed.shots.length > 0
      ? formatShotsToMarkdown({ title: task.title, summary: parsed.summary, shots: parsed.shots })
      : parsed.markdown
    return storage.saveStoryboard({
      projectId: task.projectId,
      title: task.title,
      scriptId: task.script?.id || '',
      scriptTitle: task.effectiveScript.title,
      skillId: task.skill?.id || '',
      skillName: task.skill?.name || '',
      granularity: task.granularity,
      modelId: task.model.id,
      modelName: task.model.name || task.model.modelName,
      summary: parsed.summary,
      shots: parsed.shots,
      markdown,
    })
  }

  const prepareExtractAssetsTask = async (payload, signal) => {
    const projectId = requiredString(payload.projectId, 'projectId', 120)
    const modelId = requiredString(payload.modelId, 'modelId', 120)
    const project = await storage.resolveProject(projectId)
    const { model, apiKey } = await resolveModelWithKey(ctx, config, modelId, signal)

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
    const replace = payload.replace === true
    return { projectId, project, model, apiKey, script, storyboard, skill, categories, extraRequirements, replace }
  }

  const executeExtractAssetsTask = async (task, { signal, onStage } = {}) => {
    const { systemPrompt, userPrompt } = buildAssetExtractionPrompts({
      project: task.project,
      script: task.script,
      storyboard: task.storyboard,
      skill: task.skill,
      categories: task.categories,
      extraRequirements: task.extraRequirements,
    })
    const llmRes = await llmRunner({
      model: task.model,
      apiKey: task.apiKey,
      systemPrompt,
      userPrompt,
      temperature: 0.4,
      maxTokens: 12000,
      signal,
      onStage,
    })
    signal?.throwIfAborted?.()
    onStage?.('saving', '正在解析资产清单并写入本地目录…')
    const plan = parseAssetPlanResponse(llmRes.text, task.project.aspectRatio)
    if (plan.assets.length === 0) {
      throw rpcError('parse-failed', '模型未能解析出有效资产条目，请检查模型返回或重试。')
    }
    const items = await storage.upsertAssets(
      task.projectId,
      plan.assets.map((asset) => ({
        ...asset,
        scriptId: task.script?.id || '',
        storyboardId: task.storyboard?.id || '',
      })),
      { replace: task.replace },
    )
    return {
      artDirection: plan.artDirection,
      addedCount: plan.assets.length,
      items,
    }
  }

  const prepareGenerateAssetImageTask = async (payload, signal) => {
    const projectId = requiredString(payload.projectId, 'projectId', 120)
    const assetId = requiredString(payload.assetId, 'assetId', 120)
    const modelId = requiredString(payload.modelId, 'modelId', 120)
    const { model, apiKey } = await resolveModelWithKey(ctx, config, modelId, signal)

    const assetsData = await storage.listAssets(projectId)
    const asset = assetsData.items.find((a) => a.id === assetId)
    if (!asset) throw rpcError('not-found', '找不到目标资产项。')

    const prompt = optionalString(payload.prompt, 'prompt', 16000).trim() || asset.prompt
    const negativePrompt = optionalString(payload.negativePrompt, 'negativePrompt', 4000).trim() || asset.negativePrompt || ''
    if (!prompt) throw rpcError('bad-request', '该资产缺少绘图提示词（Prompt），请先填写。')

    const referenceAssetPaths = Array.isArray(payload.referenceAssetPaths)
      ? payload.referenceAssetPaths.slice(0, 5).filter((p) => typeof p === 'string' && p.trim())
      : []
    const referenceDataUrls = Array.isArray(payload.referenceDataUrls)
      ? payload.referenceDataUrls.slice(0, 5).filter((u) => typeof u === 'string' && u.startsWith('data:image/'))
      : []

    return {
      projectId,
      assetId,
      asset,
      model,
      apiKey,
      prompt,
      negativePrompt,
      size: optionalString(payload.size, 'size', 40) || 'auto',
      quality: optionalString(payload.quality, 'quality', 40) || 'auto',
      aspectRatio: optionalString(payload.aspectRatio, 'aspectRatio', 20) || asset.aspectRatio || '1:1',
      referenceAssetPaths,
      referenceDataUrls,
    }
  }

  const executeGenerateAssetImageTask = async (task, { signal, onStage } = {}) => {
    const references = []
    for (const refPath of task.referenceAssetPaths) {
      const img = await storage.readAssetImage(task.projectId, refPath)
      references.push(`data:${img.mediaType};base64,${img.dataBase64}`)
    }
    for (const dataUrl of task.referenceDataUrls) {
      if (references.length >= 5) break
      references.push(dataUrl)
    }

    onStage?.('generating', `正在调用生图模型绘制「${task.asset.name}」…`)
    const images = await imageRunner({
      model: task.model,
      apiKey: task.apiKey,
      prompt: task.prompt,
      negativePrompt: task.negativePrompt,
      size: task.size,
      quality: task.quality,
      aspectRatio: task.aspectRatio,
      references,
      signal,
    })

    signal?.throwIfAborted?.()
    onStage?.('saving', `正在保存「${task.asset.name}」生成的图片…`)
    const saved = await storage.saveGeneratedAssetImages({
      projectId: task.projectId,
      assetId: task.assetId,
      images,
      modelId: task.model.id,
      modelName: task.model.name || task.model.modelName,
      promptUsed: task.prompt,
    })
    return {
      asset: saved.asset,
      saved: saved.saved,
      previewDataUrl: images[0]
        ? `data:${images[0].mime};base64,${images[0].data.toString('base64')}`
        : '',
    }
  }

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
      if (endpoint === 'copyModelApiKey') {
        const sourceModelId = requiredString(payload.sourceModelId, 'sourceModelId', 120)
        const targetModelId = requiredString(payload.targetModelId, 'targetModelId', 120)
        const credentials = ctx.get('credentials')
        if (credentials === undefined
          || typeof credentials.resolve !== 'function'
          || typeof credentials.set !== 'function') {
          return ok({ copied: false })
        }
        const sourceModel = findConfiguredModel(config, sourceModelId)
        if (!sourceModel) {
          throw rpcError('model-not-found', '找不到源模型配置，无法复制 API Key。')
        }
        const cred = await credentials.resolve(modelApiKeyRef(sourceModel.id))
        const apiKey = typeof cred?.value === 'string' ? cred.value : ''
        if (!apiKey) return ok({ copied: false })
        secretToRedact = apiKey
        await credentials.set(modelApiKeyRef(targetModelId), apiKey)
        return ok({ copied: true })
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
      // ---- Unified Background Jobs ----
      if (endpoint === 'listJobs') {
        const projectId = optionalString(payload.projectId, 'projectId', 120)
        const type = optionalString(payload.type, 'type', 40)
        return ok({ jobs: listJobsMatching({ projectId, type }) })
      }
      if (endpoint === 'getJob') {
        const jobId = requiredString(payload.jobId, 'jobId', 120)
        const job = jobs.get(jobId)
        if (!job) throw rpcError('not-found', '找不到对应的后台任务。')
        return ok(serializeJob(job))
      }
      if (endpoint === 'cancelJob') {
        const jobId = requiredString(payload.jobId, 'jobId', 120)
        return ok(cancelJobById(jobId))
      }
      if (endpoint === 'dismissJob') {
        const jobId = optionalString(payload.jobId, 'jobId', 120)
        const projectId = optionalString(payload.projectId, 'projectId', 120)
        const type = optionalString(payload.type, 'type', 40)
        return ok(dismissJobsMatching({ jobId, projectId, type }))
      }

      if (endpoint === 'breakdownVideo') {
        const task = await prepareBreakdownTask(payload, signal)
        secretToRedact = task.apiKey
        const saved = await executeBreakdownTask(task, { signal })
        return ok(saved)
      }
      if (endpoint === 'startBreakdownJob') {
        const task = await prepareBreakdownTask(payload, signal)
        secretToRedact = task.apiKey
        return ok(launchBackgroundJob({
          type: 'breakdown',
          projectId: task.projectId,
          title: task.title,
          videoName: task.videoName || '',
          preset: task.preset,
          modelId: task.model.id,
          modelName: task.model.name || task.model.modelName,
          initialMessage: '后台拉片已启动，正在准备调用模型…',
          successMessage: '拉片完成并已保存至本地 Markdown。',
          failMessage: '后台拉片失败。',
          secret: task.apiKey,
          run: async ({ signal: jobSignal, updateStage }) => {
            const saved = await executeBreakdownTask(task, {
              signal: jobSignal,
              onStage: (stage, message) => updateStage(stage, message),
            })
            return {
              result: {
                id: saved.id,
                title: saved.title,
                filePath: saved.filePath,
                outputDir: saved.outputDir,
              },
            }
          },
        }))
      }
      if (endpoint === 'listBreakdownJobs') {
        const projectId = optionalString(payload.projectId, 'projectId', 120)
        return ok({ jobs: listJobsMatching({ projectId, type: 'breakdown' }) })
      }
      if (endpoint === 'getBreakdownJob') {
        const jobId = requiredString(payload.jobId, 'jobId', 120)
        const job = jobs.get(jobId)
        if (!job) throw rpcError('not-found', '找不到对应的后台拉片任务。')
        return ok(serializeJob(job))
      }
      if (endpoint === 'cancelBreakdownJob') {
        const jobId = requiredString(payload.jobId, 'jobId', 120)
        return ok(cancelJobById(jobId))
      }
      if (endpoint === 'dismissBreakdownJob') {
        const jobId = optionalString(payload.jobId, 'jobId', 120)
        const projectId = optionalString(payload.projectId, 'projectId', 120)
        return ok(dismissJobsMatching({ jobId, projectId, type: 'breakdown' }))
      }

      // ---- 4. Style Distillation / Skills ----
      if (endpoint === 'listSkills') {
        const projectId = requiredString(payload.projectId, 'projectId', 120)
        return ok(await storage.listSkills(projectId))
      }
      if (endpoint === 'distillStyle') {
        const task = await prepareStyleTask(payload, signal)
        secretToRedact = task.apiKey
        return ok(await executeStyleTask(task, { signal }))
      }
      if (endpoint === 'startStyleJob') {
        const task = await prepareStyleTask(payload, signal)
        secretToRedact = task.apiKey
        return ok(launchBackgroundJob({
          type: 'style',
          projectId: task.projectId,
          title: task.skillName,
          modelId: task.model.id,
          modelName: task.model.name || task.model.modelName,
          initialMessage: `正在提炼风格 Skill（共 ${task.docs.length} 篇参考文档）…`,
          successMessage: '风格 Skill 提炼完成并已保存。',
          failMessage: '后台风格提炼失败。',
          secret: task.apiKey,
          run: async ({ signal: jobSignal, updateStage }) => {
            const saved = await executeStyleTask(task, {
              signal: jobSignal,
              onStage: (stage, message) => updateStage(stage, message),
            })
            return {
              stageMessage: saved.exportedPath
                ? `已保存并导出至 ${saved.exportedPath}`
                : '风格 Skill 提炼完成并已保存。',
              result: {
                id: saved.id,
                title: saved.name,
                filePath: saved.exportedPath || saved.filePath || '',
              },
            }
          },
        }))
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
        const task = await prepareScriptTask(payload, signal)
        secretToRedact = task.apiKey
        return ok(await executeScriptTask(task, { signal }))
      }
      if (endpoint === 'startScriptJob') {
        const task = await prepareScriptTask(payload, signal)
        secretToRedact = task.apiKey
        return ok(launchBackgroundJob({
          type: 'script',
          subtype: 'generate',
          projectId: task.projectId,
          title: task.title || `${task.project.name} 新剧本`,
          modelId: task.model.id,
          modelName: task.model.name || task.model.modelName,
          meta: { skillId: task.skill?.id || '', skillName: task.skill?.name || '' },
          initialMessage: '后台剧本创作已启动，正在调用模型生成…',
          successMessage: '剧本创作完成并已保存。',
          failMessage: '后台剧本创作失败。',
          secret: task.apiKey,
          run: async ({ signal: jobSignal, updateStage }) => {
            const saved = await executeScriptTask(task, {
              signal: jobSignal,
              onStage: (stage, message) => updateStage(stage, message),
            })
            return {
              result: {
                id: saved.id,
                title: saved.title,
                filePath: saved.filePath || '',
              },
            }
          },
        }))
      }
      if (endpoint === 'reviseScript') {
        const task = await prepareReviseScriptTask(payload, signal)
        secretToRedact = task.apiKey
        return ok(await executeReviseScriptTask(task, { signal }))
      }
      if (endpoint === 'startReviseScriptJob') {
        const task = await prepareReviseScriptTask(payload, signal)
        secretToRedact = task.apiKey
        return ok(launchBackgroundJob({
          type: 'script',
          subtype: 'revise',
          projectId: task.projectId,
          title: `${task.script.title}（AI 润色）`,
          modelId: task.model.id,
          modelName: task.model.name || task.model.modelName,
          meta: {
            scriptId: task.script.id,
            skillId: task.skill?.id || task.script.skillId || '',
            skillName: task.skill?.name || task.script.skillName || '',
          },
          initialMessage: '后台剧本润色已启动，正在按修改意见调整…',
          successMessage: '剧本已按修改意见更新并保存。',
          failMessage: '后台剧本润色失败。',
          secret: task.apiKey,
          run: async ({ signal: jobSignal, updateStage }) => {
            const updated = await executeReviseScriptTask(task, {
              signal: jobSignal,
              onStage: (stage, message) => updateStage(stage, message),
            })
            return {
              result: {
                id: updated.id,
                title: updated.title,
                filePath: updated.filePath || '',
              },
            }
          },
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
        const task = await prepareStoryboardTask(payload, signal)
        secretToRedact = task.apiKey
        return ok(await executeStoryboardTask(task, { signal }))
      }
      if (endpoint === 'startStoryboardJob') {
        const task = await prepareStoryboardTask(payload, signal)
        secretToRedact = task.apiKey
        return ok(launchBackgroundJob({
          type: 'storyboard',
          projectId: task.projectId,
          title: task.title,
          modelId: task.model.id,
          modelName: task.model.name || task.model.modelName,
          initialMessage: '后台镜头拆分已启动，正在调用模型生成分镜表…',
          successMessage: '镜头拆分完成并已保存。',
          failMessage: '后台镜头拆分失败。',
          secret: task.apiKey,
          run: async ({ signal: jobSignal, updateStage }) => {
            const saved = await executeStoryboardTask(task, {
              signal: jobSignal,
              onStage: (stage, message) => updateStage(stage, message),
            })
            const shotCount = Array.isArray(saved.shots) ? saved.shots.length : 0
            return {
              stageMessage: `已拆分 ${shotCount} 个镜头并保存至本地。`,
              result: {
                id: saved.id,
                title: saved.title,
                shotCount,
                filePath: saved.filePath || '',
              },
            }
          },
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
        const task = await prepareExtractAssetsTask(payload, signal)
        secretToRedact = task.apiKey
        return ok(await executeExtractAssetsTask(task, { signal }))
      }
      if (endpoint === 'startExtractAssetsJob') {
        const task = await prepareExtractAssetsTask(payload, signal)
        secretToRedact = task.apiKey
        const sourceName = task.storyboard?.title || task.script?.title || task.project.name
        return ok(launchBackgroundJob({
          type: 'assets',
          subtype: 'extract',
          projectId: task.projectId,
          title: `提取美术资产 · ${sourceName}`,
          modelId: task.model.id,
          modelName: task.model.name || task.model.modelName,
          initialMessage: '后台资产提取已启动，正在分析剧本与分镜…',
          successMessage: '美术资产提取完成并已写入清单。',
          failMessage: '后台资产提取失败。',
          secret: task.apiKey,
          run: async ({ signal: jobSignal, updateStage }) => {
            const res = await executeExtractAssetsTask(task, {
              signal: jobSignal,
              onStage: (stage, message) => updateStage(stage, message),
            })
            return {
              stageMessage: `已提取并新增 ${res.addedCount} 项美术资产${res.artDirection ? ` · ${res.artDirection.slice(0, 60)}` : ''}`,
              result: {
                addedCount: res.addedCount,
                artDirection: res.artDirection || '',
              },
            }
          },
        }))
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
        const task = await prepareGenerateAssetImageTask(payload, signal)
        secretToRedact = task.apiKey
        return ok(await executeGenerateAssetImageTask(task, { signal }))
      }
      if (endpoint === 'startGenerateAssetImageJob') {
        const task = await prepareGenerateAssetImageTask(payload, signal)
        secretToRedact = task.apiKey
        return ok(launchBackgroundJob({
          type: 'assets',
          subtype: 'image',
          projectId: task.projectId,
          title: `出图 · ${task.asset.name}`,
          modelId: task.model.id,
          modelName: task.model.name || task.model.modelName,
          meta: { assetId: task.assetId },
          initialMessage: `后台出图已启动，正在绘制「${task.asset.name}」…`,
          successMessage: `「${task.asset.name}」图片生成完成并已归档。`,
          failMessage: `「${task.asset.name}」出图失败。`,
          secret: task.apiKey,
          run: async ({ signal: jobSignal, updateStage }) => {
            const res = await executeGenerateAssetImageTask(task, {
              signal: jobSignal,
              onStage: (stage, message) => updateStage(stage, message),
            })
            return {
              result: {
                assetId: task.assetId,
                title: task.asset.name,
                filePath: res.saved?.[0]?.filePath || '',
              },
            }
          },
        }))
      }
      if (endpoint === 'startBatchGenerateAssetsJob') {
        const projectId = requiredString(payload.projectId, 'projectId', 120)
        const modelId = requiredString(payload.modelId, 'modelId', 120)
        await storage.resolveProject(projectId)
        const { model, apiKey } = await resolveModelWithKey(ctx, config, modelId, signal)
        secretToRedact = apiKey

        const assetsData = await storage.listAssets(projectId)
        const requestedIds = Array.isArray(payload.assetIds) ? payload.assetIds.map(String) : []
        const idSet = new Set(requestedIds)
        const targetAssets = requestedIds.length > 0
          ? assetsData.items.filter((a) => idSet.has(a.id) && a.prompt)
          : assetsData.items.filter((a) => (!Array.isArray(a.images) || a.images.length === 0) && a.prompt)
        if (targetAssets.length === 0) {
          throw rpcError('bad-request', '没有符合条件的待出图资产项（请确保资产已填写绘图提示词）。')
        }

        const size = optionalString(payload.size, 'size', 40) || 'auto'
        const quality = optionalString(payload.quality, 'quality', 40) || 'auto'
        const refSelections = (payload.refSelections && typeof payload.refSelections === 'object') ? payload.refSelections : {}
        const refDataUrls = (payload.refDataUrls && typeof payload.refDataUrls === 'object') ? payload.refDataUrls : {}

        return ok(launchBackgroundJob({
          type: 'assets',
          subtype: 'batch-image',
          projectId,
          title: `批量资产出图（${targetAssets.length} 项）`,
          modelId: model.id,
          modelName: model.name || model.modelName,
          meta: { total: targetAssets.length, completedCount: 0, failedCount: 0, currentAssetId: '' },
          initialMessage: `准备批量生成 ${targetAssets.length} 项美术资产…`,
          successMessage: `批量出图完成（共 ${targetAssets.length} 项）。`,
          failMessage: '批量出图失败。',
          secret: apiKey,
          run: async ({ signal: jobSignal, updateStage }) => {
            let completedCount = 0
            let failedCount = 0
            const errors = []
            for (let i = 0; i < targetAssets.length; i += 1) {
              jobSignal.throwIfAborted()
              const asset = targetAssets[i]
              updateStage('generating', `批量出图 (${i + 1}/${targetAssets.length})：正在生成「${asset.name}」…`, {
                currentAssetId: asset.id,
                completedCount,
                failedCount,
              })
              try {
                const refPath = typeof refSelections[asset.id] === 'string' ? refSelections[asset.id].trim() : ''
                const refUrl = typeof refDataUrls[asset.id] === 'string' && refDataUrls[asset.id].startsWith('data:image/')
                  ? refDataUrls[asset.id]
                  : ''
                await executeGenerateAssetImageTask({
                  projectId,
                  assetId: asset.id,
                  asset,
                  model,
                  apiKey,
                  prompt: asset.prompt,
                  negativePrompt: asset.negativePrompt || '',
                  size,
                  quality,
                  aspectRatio: asset.aspectRatio || '1:1',
                  referenceAssetPaths: refPath ? [refPath] : [],
                  referenceDataUrls: refUrl ? [refUrl] : [],
                }, { signal: jobSignal })
                completedCount += 1
                updateStage('generating', `批量出图 (${i + 1}/${targetAssets.length})：已完成「${asset.name}」`, {
                  currentAssetId: '',
                  completedCount,
                  failedCount,
                })
              } catch (err) {
                if (jobSignal.aborted || err?.name === 'AbortError') throw err
                failedCount += 1
                errors.push(`${asset.name}：${redactSecret(err?.message || String(err), apiKey)}`)
                updateStage('generating', `批量出图 (${i + 1}/${targetAssets.length})：「${asset.name}」失败，继续下一项…`, {
                  currentAssetId: '',
                  completedCount,
                  failedCount,
                })
              }
            }
            if (completedCount === 0 && failedCount > 0) {
              throw new Error(errors.slice(0, 3).join('；'))
            }
            return {
              stageMessage: failedCount > 0
                ? `批量出图完成：成功 ${completedCount} 项，失败 ${failedCount} 项。`
                : `批量出图完成：全部 ${completedCount} 项已归档。`,
              meta: { currentAssetId: '', completedCount, failedCount, total: targetAssets.length },
              result: { completedCount, failedCount, total: targetAssets.length, errors },
            }
          },
        }))
      }
      if (endpoint === 'readAssetImage') {
        const projectId = requiredString(payload.projectId, 'projectId', 120)
        const filePath = requiredString(payload.filePath, 'filePath', 1000)
        return ok(await storage.readAssetImage(projectId, filePath))
      }

      throw rpcError('bad-request', `不支持的媒体工作台请求：${endpoint}`, { endpoint })
    } catch (error) {
      return failure(error, secretToRedact)
    }
  }

  ctx.inject(['connection', 'webServer'], (scoped) => {
    const connection = scoped.get('connection')
    const webServer = scoped.get('webServer')
    if (typeof connection?.admit !== 'function' || typeof webServer?.register !== 'function') return
    scoped.effect(() => {
      const disposeRoute = webServer.register({
        kind: 'prefix',
        path: RPC_CHANNEL,
        handler: (req, res) => serveRpc(req, res, connection, dispatch),
      })
      return () => {
        if (typeof disposeRoute === 'function') disposeRoute()
        cancelAllRunningJobs()
      }
    }, 'media-workbench: RPC prefix route')
  })

  return { dispatch, storage }
}
