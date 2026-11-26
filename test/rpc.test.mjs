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
  const webServer = { register(route) { routes.push(route); return () => {} } }
  const connection = {
    admit() { return connectionAvailable ? { peer: { id: 'peer-1' } } : { rejection: 401 } },
  }
  const credentials = {
    async resolve(ref) {
      resolvedRefs.push(ref)
      return secret ? { value: secret, source: 'test' } : undefined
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
