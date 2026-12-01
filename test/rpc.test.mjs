import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { apply as applyPlugin } from '../src/index.js'
import { modelApiKeyRef, registerMediaRpc, RPC_CHANNEL } from '../src/rpc.js'
import { createMediaStorage } from '../src/storage.js'

const MODEL_TEXT = {
  id: 'm-text-1',
  name: 'Gemini Pro',
  baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
  modelName: 'gemini-2.5-pro',
  apiFormat: 'gemini',
  role: 'multimodal',
  hasApiKey: true,
}
const MODEL_IMG = {
  id: 'm-img-1',
  name: 'GPT Image',
  baseUrl: 'https://api.openai.com/v1',
  modelName: 'gpt-image-1',
  apiFormat: 'openai-images',
  role: 'image',
  hasApiKey: true,
}
const SECRET_KEY = 'sk-media-secret-key-999'

function exchange(handler, { endpoint, payload = {}, method = 'POST', mediaType = 'application/json', body } = {}) {
  return new Promise((resolve, reject) => {
    const text = body ?? JSON.stringify({
      type: 'client-request',
      rpcId: 'rpc-1',
      method: endpoint,
      payload,
    })
    const listeners = new Map()
    const on = (map, event, fn) => map.set(event, [...(map.get(event) ?? []), fn])
    const req = {
      method,
      url: `${RPC_CHANNEL}/${endpoint}`,
      headers: { 'content-type': mediaType },
      on(event, fn) { on(listeners, event, fn); return this },
    }
    const res = {
      writableEnded: false,
      headersSent: false,
      status: 200,
      headers: {},
      body: '',
      writeHead(status, headers) { this.status = status; this.headers = headers; this.headersSent = true; return this },
      end(out = '') {
        this.body = out
        this.writableEnded = true
        let parsed
        try { parsed = JSON.parse(out) } catch { parsed = out }
        resolve({ status: this.status, body: parsed })
      },
      on() { return this },
    }
    Promise.resolve(handler(req, res)).catch(reject)
    queueMicrotask(() => {
      for (const fn of listeners.get('data') ?? []) fn(Buffer.from(text))
      for (const fn of listeners.get('end') ?? []) fn()
    })
  })
}

async function setupRpc({
  models = [MODEL_TEXT, MODEL_IMG],
  secret = SECRET_KEY,
  connectionAvailable = true,
  callLlm,
  testModelConnection,
  generateAssetImages,
} = {}) {
  const base = await mkdtemp(path.join(os.tmpdir(), 'dsh-media-rpc-'))
  const storage = createMediaStorage({
    getProjectsRoot: () => path.join(base, 'workspace'),
    getDefaultBreakdownDir: () => path.join(base, 'breakdowns'),
    getSkillsExportDir: () => path.join(base, 'skills'),
  })

  const routes = []
  const resolvedRefs = []
  const credentialWrites = new Map()
  const webServer = { register(route) { routes.push(route); return () => {} } }
  const connection = {
    admit() { return connectionAvailable ? { peer: { id: 'peer-1' } } : { rejection: 401 } },
  }
  const credentials = {
    async resolve(ref) {
      resolvedRefs.push(ref)
      if (credentialWrites.has(ref)) return { value: credentialWrites.get(ref), source: 'test' }
      return secret ? { value: secret, source: 'test' } : undefined
    },
    async set(ref, value) {
      credentialWrites.set(ref, value)
    },
    async unset(ref) {
      credentialWrites.delete(ref)
    },
  }
  const get = (name) => {
    if (name === 'connection') return connection
    if (name === 'webServer') return webServer
    if (name === 'credentials') return credentials
    return undefined
  }
  const ctx = {
    get,
    inject(_names, callback) {
      callback({ get, effect(fn) { return fn() } })
    },
  }
  registerMediaRpc(ctx, { models: { get: () => models } }, {
    storage,
    callLlm,
    testModelConnection,
    generateAssetImages,
  })

  return {
    base,
    resolvedRefs,
    credentialWrites,
    call: (endpoint, payload) => exchange(routes[0].handler, { endpoint, payload }).then((r) => r.body.result),
    exchange: (opts) => exchange(routes[0].handler, opts),
    cleanup: () => rm(base, { recursive: true, force: true }),
  }
}

test('full end-to-end 7-stage media pipeline over authenticated RPC without ever leaking API keys', async () => {
  const llmCalls = []
  const imgCalls = []
  const env = await setupRpc({
    async testModelConnection({ model, apiKey }) {
      assert.equal(apiKey, SECRET_KEY)
      return { ok: true, elapsedMs: 12, message: `OK ${model.modelName}` }
    },
    async callLlm({ systemPrompt, userPrompt, apiKey }) {
      assert.equal(apiKey, SECRET_KEY)
      llmCalls.push({ systemPrompt, userPrompt })
      if (userPrompt.includes('完整拉片')) {
        return { text: '# 测试拉片\n\n| 镜号 | 景别 |\n| --- | --- |\n| S01 | 近景 |' }
      }
      if (userPrompt.includes('提炼并制作风格 Skill')) {
        return { text: '# 悬疑短剧风格 Skill\n\n## 1. 风格定义\n高对比冷暖霓虹。' }
      }
      if (userPrompt.includes('完整分场剧本')) {
        return { text: '# 《雨夜列车》\n\n## 第一场\n林深握着怀表站在雨中。' }
      }
      if (systemPrompt.includes('分镜师')) {
        return {
          text: JSON.stringify({
            summary: '1 镜开场',
            shots: [{
              shotNumber: 'S01-01',
              scene: '第一场',
              durationSec: 4,
              shotSize: '近景',
              cameraAngle: '平视',
              cameraMovement: '缓推',
              visualDescription: '林深手握怀表',
              lightingColor: '冷青光',
              dialogue: '时间到了。',
              audioSfx: '雨声',
              characters: ['林深'],
              props: ['黄铜怀表'],
              location: '雨夜站台',
              imagePrompt: 'close up detective holding pocket watch in rain',
            }],
          }),
        }
      }
      return {
        text: JSON.stringify({
          artDirection: '电影级冷暖霓虹',
          assets: [
            { name: '林深 - 角色定妆图', category: 'character', description: '侦探', prompt: 'detective portrait' },
            { name: '林深 - 三视图', category: 'turnaround', description: '三视图', prompt: 'detective 3-view turnaround' },
            { name: '黄铜怀表', category: 'prop', description: '怀表', prompt: 'brass pocket watch' },
            { name: '雨夜站台', category: 'scene', description: '站台', prompt: 'rainy neon platform' },
          ],
        }),
      }
    },
    async generateAssetImages({ prompt, references, apiKey }) {
      assert.equal(apiKey, SECRET_KEY)
      imgCalls.push({ prompt, refCount: references.length })
      return [{ data: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), mime: 'image/png' }]
    },
  })

  try {
    // 1. Test model connectivity
    const probe = await env.call('testModel', { modelId: MODEL_TEXT.id })
    assert.equal(probe.ok, true)
    assert.deepEqual(env.resolvedRefs, [modelApiKeyRef(MODEL_TEXT.id)])

    // 2. Create project with custom breakdown save path
    const customMdDir = path.join(env.base, 'my-breakdowns')
    const projRes = await env.call('createProject', {
      name: '雨夜列车',
      aspectRatio: '16:9',
      breakdownOutputDir: customMdDir,
    })
    assert.equal(projRes.ok, true)
    const projectId = projRes.value.id

    // 3. Video upload + breakdown saved to configured local path
    const initUp = await env.call('uploadVideoInit', { projectId, fileName: 'demo.mp4', mimeType: 'video/mp4', totalBytes: 8 })
    await env.call('uploadVideoChunk', { uploadId: initUp.value.uploadId, chunkBase64: Buffer.from('01234567').toString('base64') })
    await env.call('uploadVideoComplete', { uploadId: initUp.value.uploadId })

    const bdRes = await env.call('breakdownVideo', {
      projectId,
      modelId: MODEL_TEXT.id,
      uploadId: initUp.value.uploadId,
      fileName: 'demo-breakdown.md',
    })
    assert.equal(bdRes.ok, true)
    assert.equal(bdRes.value.filePath, path.join(customMdDir, 'demo-breakdown.md'))
    assert.ok((await readFile(bdRes.value.filePath, 'utf8')).includes('# 测试拉片'))

    // 4. Distill style skill from breakdown + manual uploaded doc, export to DSH skills
    const skRes = await env.call('distillStyle', {
      projectId,
      modelId: MODEL_TEXT.id,
      skillName: '悬疑霓虹风格',
      breakdownIds: [bdRes.value.id],
      uploadedDocs: [{ title: 'manual-ref.md', content: '补充色彩规范' }],
      exportToDsh: true,
    })
    assert.equal(skRes.ok, true)
    assert.ok(skRes.value.exportedPath.endsWith('SKILL.md'))
    assert.ok((await readFile(skRes.value.exportedPath, 'utf8')).startsWith('---\n'))

    // 5. Generate script with style skill
    const scRes = await env.call('generateScript', {
      projectId,
      modelId: MODEL_TEXT.id,
      skillId: skRes.value.id,
      title: '雨夜列车',
      concept: '侦探在雨夜末班列车上寻找消失的乘客',
    })
    assert.equal(scRes.ok, true)
    assert.equal(scRes.value.skillId, skRes.value.id)

    // 6. Generate shot breakdown from script
    const sbRes = await env.call('generateStoryboard', {
      projectId,
      modelId: MODEL_TEXT.id,
      scriptId: scRes.value.id,
    })
    assert.equal(sbRes.ok, true)
    assert.equal(sbRes.value.shots.length, 1)
    assert.equal(sbRes.value.shots[0].shotNumber, 'S01-01')

    // 7A. Extract assets from script + storyboard
    const extRes = await env.call('extractAssets', {
      projectId,
      modelId: MODEL_TEXT.id,
      scriptId: scRes.value.id,
      storyboardId: sbRes.value.id,
    })
    assert.equal(extRes.ok, true)
    assert.equal(extRes.value.addedCount, 4)
    const characterAsset = extRes.value.items.find((a) => a.category === 'character')
    const turnaroundAsset = extRes.value.items.find((a) => a.category === 'turnaround')
    assert.ok(characterAsset && turnaroundAsset)

    // 7B. Generate character portrait, then use it as reference image for 3-view turnaround
    const genChar = await env.call('generateAssetImage', {
      projectId,
      assetId: characterAsset.id,
      modelId: MODEL_IMG.id,
    })
    assert.equal(genChar.ok, true)
    assert.equal(genChar.value.saved.length, 1)

    const genTurnaround = await env.call('generateAssetImage', {
      projectId,
      assetId: turnaroundAsset.id,
      modelId: MODEL_IMG.id,
      referenceAssetPaths: [genChar.value.saved[0].filePath],
    })
    assert.equal(genTurnaround.ok, true)
    assert.equal(imgCalls[1].refCount, 1)

    // Verify no response ever contained the secret API key
    const allResponses = JSON.stringify([probe, projRes, bdRes, skRes, scRes, sbRes, extRes, genChar, genTurnaround])
    assert.equal(allResponses.includes(SECRET_KEY), false)
    assert.equal(llmCalls.length, 5)
  } finally {
    await env.cleanup()
  }
})

test('rejects unauthorized requests, invalid HTTP methods, and redacts leaked secrets from errors', async () => {
  const unauth = await setupRpc({ connectionAvailable: false })
  try {
    const res = await unauth.exchange({ endpoint: 'listProjects' })
    assert.equal(res.status, 401)
  } finally {
    await unauth.cleanup()
  }

  const leaking = await setupRpc({
    async testModelConnection() {
      throw new Error(`Upstream denied key=${SECRET_KEY}`)
    },
  })
  try {
    assert.equal((await leaking.exchange({ endpoint: 'listProjects', method: 'GET' })).status, 404)
    assert.equal((await leaking.exchange({ endpoint: 'listProjects', mediaType: 'text/plain' })).status, 415)
    const errRes = await leaking.call('testModel', { modelId: MODEL_TEXT.id })
    assert.equal(errRes.ok, false)
    assert.equal(errRes.error.message.includes(SECRET_KEY), false)
    assert.ok(errRes.error.message.includes('[redacted]'))
  } finally {
    await leaking.cleanup()
  }
})

test('apply suppresses auto settings form and mounts RPC route', () => {
  const configured = []
  const injections = []
  const fiber = { uid: 'media-fiber' }
  const ctx = {
    fiber,
    get: () => undefined,
    inject(names, callback) {
      injections.push(names)
      if (names[0] === 'settings') {
        callback({
          settings: {
            configure(presentation, owner) { configured.push({ presentation, owner }); return () => {} },
          },
          effect(fn) { return fn() },
        })
      }
    },
  }
  applyPlugin(ctx, {})
  assert.deepEqual(configured, [{ presentation: { auto: false }, owner: fiber }])
  assert.deepEqual(injections, [['settings'], ['connection', 'webServer']])
})

test('background breakdown jobs return immediately, report stages, save Markdown, support cancel and redact secrets', async () => {
  const pendingCalls = []
  const env = await setupRpc({
    async callLlm({ signal, onStage, userPrompt }) {
      onStage?.('analyzing', '正在等待模型返回拉片结果（后台运行中）…')
      return new Promise((resolve, reject) => {
        const entry = { signal, onStage, userPrompt, resolve, reject }
        pendingCalls.push(entry)
        signal?.addEventListener('abort', () => {
          const err = new Error('aborted')
          err.name = 'AbortError'
          reject(err)
        }, { once: true })
      })
    },
  })

  try {
    const customMdDir = path.join(env.base, 'bg-breakdowns')
    const projRes = await env.call('createProject', {
      name: '后台拉片测试项目',
      breakdownOutputDir: customMdDir,
    })
    assert.equal(projRes.ok, true)
    const projectId = projRes.value.id

    const frame = { timestamp: '00:01', dataUrl: 'data:image/jpeg;base64,/9j/4AAQ' }

    // 1. Start job 1 -> returns immediately while LLM call is still pending
    const start1 = await env.call('startBreakdownJob', {
      projectId,
      modelId: MODEL_TEXT.id,
      videoName: 'ep01.mp4',
      frames: [frame],
      fileName: 'ep01-bg.md',
    })
    assert.equal(start1.ok, true)
    assert.equal(start1.value.status, 'running')
    assert.equal(pendingCalls.length, 1)

    // Verify listBreakdownJobs & getBreakdownJob show live running state
    const listed1 = await env.call('listBreakdownJobs', { projectId })
    assert.equal(listed1.ok, true)
    assert.equal(listed1.value.jobs.length, 1)
    assert.equal(listed1.value.jobs[0].id, start1.value.id)
    assert.equal(listed1.value.jobs[0].stage, 'analyzing')

    // Refuses to dismiss while running
    const badDismiss = await env.call('dismissBreakdownJob', { jobId: start1.value.id })
    assert.equal(badDismiss.ok, false)

    // Resolve LLM for job 1 and wait for background completion
    pendingCalls[0].resolve({ text: '# 后台拉片报告\n\n完成！' })
    let job1 = null
    for (let i = 0; i < 30; i += 1) {
      const res = await env.call('getBreakdownJob', { jobId: start1.value.id })
      job1 = res.value
      if (job1.status !== 'running') break
      await new Promise((r) => setTimeout(r, 10))
    }
    assert.equal(job1.status, 'completed')
    assert.equal(job1.result.filePath, path.join(customMdDir, 'ep01-bg.md'))
    assert.ok((await readFile(job1.result.filePath, 'utf8')).includes('# 后台拉片报告'))

    // 2. Start job 2 and cancel it cleanly
    const start2 = await env.call('startBreakdownJob', {
      projectId,
      modelId: MODEL_TEXT.id,
      videoName: 'ep02.mp4',
      frames: [frame],
    })
    assert.equal(start2.ok, true)
    assert.equal(pendingCalls.length, 2)
    assert.equal(pendingCalls[1].signal.aborted, false)

    const cancelled = await env.call('cancelBreakdownJob', { jobId: start2.value.id })
    assert.equal(cancelled.ok, true)
    assert.equal(cancelled.value.status, 'cancelled')
    assert.equal(pendingCalls[1].signal.aborted, true)

    // 3. Start job 3 and fail with secret in error -> secret must be redacted
    const start3 = await env.call('startBreakdownJob', {
      projectId,
      modelId: MODEL_TEXT.id,
      videoName: 'ep03.mp4',
      frames: [frame],
    })
    assert.equal(start3.ok, true)
    pendingCalls[2].reject(new Error(`Upstream error for key ${SECRET_KEY}`))
    let job3 = null
    for (let i = 0; i < 30; i += 1) {
      const res = await env.call('getBreakdownJob', { jobId: start3.value.id })
      job3 = res.value
      if (job3.status !== 'running') break
      await new Promise((r) => setTimeout(r, 10))
    }
    assert.equal(job3.status, 'failed')
    assert.equal(job3.error.includes(SECRET_KEY), false)
    assert.ok(job3.error.includes('[redacted]'))

    // 4. Dismiss all finished jobs
    const cleared = await env.call('dismissBreakdownJob', { projectId })
    assert.equal(cleared.ok, true)
    assert.equal(cleared.value.removedCount, 3)
    const afterClear = await env.call('listBreakdownJobs', { projectId })
    assert.equal(afterClear.value.jobs.length, 0)
  } finally {
    await env.cleanup()
  }
})

test('all pipeline nodes (style, script, revise, storyboard, extractAssets, single/batch image) run in background via unified jobs API', async () => {
  const waitJobDone = async (env, jobId) => {
    let job = null
    for (let i = 0; i < 40; i += 1) {
      const res = await env.call('getJob', { jobId })
      assert.equal(res.ok, true)
      job = res.value
      if (job.status !== 'running') break
      await new Promise((r) => setTimeout(r, 10))
    }
    return job
  }

  let imgCalls = 0
  const env = await setupRpc({
    async callLlm({ systemPrompt, userPrompt }) {
      await new Promise((r) => setTimeout(r, 5))
      if (userPrompt.includes('提炼并制作风格 Skill')) {
        return { text: '# 后台风格 Skill\n\n冷暖对比。' }
      }
      if (userPrompt.includes('修改意见')) {
        return { text: '# 《暗夜行动》\n\n润色后版本。' }
      }
      if (userPrompt.includes('完整分场剧本')) {
        return { text: '# 《暗夜行动》\n\n第一场：雨夜天台。' }
      }
      if (systemPrompt.includes('分镜师')) {
        return {
          text: JSON.stringify({
            summary: '2 镜分镜',
            shots: [
              { shotNumber: 'S01', scene: '第一场', durationSec: 3, shotSize: '全景', visualDescription: '雨夜天台', imagePrompt: 'rooftop rain' },
              { shotNumber: 'S02', scene: '第一场', durationSec: 2, shotSize: '特写', visualDescription: '主角回眸', imagePrompt: 'detective closeup' },
            ],
          }),
        }
      }
      return {
        text: JSON.stringify({
          artDirection: '赛博冷蓝',
          assets: [
            { name: '主角定妆', category: 'character', description: '风衣侦探', prompt: 'detective portrait' },
            { name: '雨夜天台', category: 'scene', description: '霓虹天台', prompt: 'neon rooftop' },
            { name: '加密U盘', category: 'prop', description: '金属U盘', prompt: 'cyber usb drive' },
          ],
        }),
      }
    },
    async generateAssetImages() {
      imgCalls += 1
      await new Promise((r) => setTimeout(r, 5))
      return [{ data: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), mime: 'image/png' }]
    },
  })

  try {
    const projRes = await env.call('createProject', { name: '全节点后台测试' })
    const projectId = projRes.value.id

    // 4. Style Skill background job
    const styleStart = await env.call('startStyleJob', {
      projectId,
      modelId: MODEL_TEXT.id,
      skillName: '冷蓝悬疑风',
      uploadedDocs: [{ title: 'ref.md', content: '# 参考\n快节奏剪辑' }],
      exportToDsh: true,
    })
    assert.equal(styleStart.ok, true)
    assert.equal(styleStart.value.type, 'style')
    assert.equal(styleStart.value.status, 'running')
    const styleJob = await waitJobDone(env, styleStart.value.id)
    assert.equal(styleJob.status, 'completed')
    assert.ok(styleJob.result.id)

    // 5A. Script generation background job
    const scriptStart = await env.call('startScriptJob', {
      projectId,
      modelId: MODEL_TEXT.id,
      skillId: styleJob.result.id,
      title: '暗夜行动',
      concept: '侦探在雨夜天台追查神秘U盘',
    })
    assert.equal(scriptStart.ok, true)
    assert.equal(scriptStart.value.type, 'script')
    const scriptJob = await waitJobDone(env, scriptStart.value.id)
    assert.equal(scriptJob.status, 'completed')
    const scriptId = scriptJob.result.id

    // 5B. Script revise background job
    const reviseStart = await env.call('startReviseScriptJob', {
      projectId,
      scriptId,
      modelId: MODEL_TEXT.id,
      feedback: '增强开场节奏',
    })
    assert.equal(reviseStart.ok, true)
    assert.equal(reviseStart.value.subtype, 'revise')
    const reviseJob = await waitJobDone(env, reviseStart.value.id)
    assert.equal(reviseJob.status, 'completed')

    // 6. Storyboard background job
    const sbStart = await env.call('startStoryboardJob', {
      projectId,
      modelId: MODEL_TEXT.id,
      scriptId,
    })
    assert.equal(sbStart.ok, true)
    assert.equal(sbStart.value.type, 'storyboard')
    const sbJob = await waitJobDone(env, sbStart.value.id)
    assert.equal(sbJob.status, 'completed')
    assert.equal(sbJob.result.shotCount, 2)

    // 7A. Extract assets background job
    const extStart = await env.call('startExtractAssetsJob', {
      projectId,
      modelId: MODEL_TEXT.id,
      scriptId,
      storyboardId: sbJob.result.id,
    })
    assert.equal(extStart.ok, true)
    assert.equal(extStart.value.type, 'assets')
    const extJob = await waitJobDone(env, extStart.value.id)
    assert.equal(extJob.status, 'completed')
    assert.equal(extJob.result.addedCount, 3)

    const assetsList = await env.call('listAssets', { projectId })
    assert.equal(assetsList.value.items.length, 3)
    const [a1, a2, a3] = assetsList.value.items

    // 7B. Single asset image background job
    const imgStart = await env.call('startGenerateAssetImageJob', {
      projectId,
      assetId: a1.id,
      modelId: MODEL_IMG.id,
    })
    assert.equal(imgStart.ok, true)
    assert.equal(imgStart.value.meta.assetId, a1.id)
    const imgJob = await waitJobDone(env, imgStart.value.id)
    assert.equal(imgJob.status, 'completed')

    // 7C. Batch asset image background job for remaining 2 assets
    const batchStart = await env.call('startBatchGenerateAssetsJob', {
      projectId,
      modelId: MODEL_IMG.id,
      assetIds: [a2.id, a3.id],
    })
    assert.equal(batchStart.ok, true)
    assert.equal(batchStart.value.subtype, 'batch-image')
    const batchJob = await waitJobDone(env, batchStart.value.id)
    assert.equal(batchJob.status, 'completed')
    assert.equal(batchJob.result.completedCount, 2)
    assert.equal(imgCalls, 3)

    // Unified listJobs and type-filtered dismissJob
    const allJobs = await env.call('listJobs', { projectId })
    assert.equal(allJobs.value.jobs.length, 7)

    const dismissAssets = await env.call('dismissJob', { projectId, type: 'assets' })
    assert.equal(dismissAssets.value.removedCount, 3)
    const remaining = await env.call('listJobs', { projectId })
    assert.equal(remaining.value.jobs.length, 4)
  } finally {
    await env.cleanup()
  }
})

test('copyModelApiKey copies the stored credential from source model to target model', async () => {
  const env = await setupRpc({ secret: SECRET_KEY })
  try {
    const res = await env.call('copyModelApiKey', {
      sourceModelId: MODEL_TEXT.id,
      targetModelId: 'm-copy-1',
    })
    assert.equal(res.ok, true)
    assert.equal(res.value.copied, true)
    assert.equal(env.credentialWrites.get(modelApiKeyRef('m-copy-1')), SECRET_KEY)

    // Unknown source fails with model-not-found and writes nothing.
    const missing = await env.call('copyModelApiKey', {
      sourceModelId: 'no-such-model',
      targetModelId: 'm-copy-2',
    })
    assert.equal(missing.ok, false)
    assert.equal(missing.error.code, 'model-not-found')
    assert.equal(env.credentialWrites.has(modelApiKeyRef('m-copy-2')), false)
  } finally {
    await env.cleanup()
  }
})
