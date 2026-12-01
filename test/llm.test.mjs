import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { callLlm, testModelConnection } from '../src/llm.js'

test('callLlm openai-chat sends keyframes as image_url and redacts API key on error', async () => {
  let capturedUrl = ''
  let capturedInit = null
  const fetchImpl = async (url, init) => {
    capturedUrl = url
    capturedInit = init
    return {
      ok: true,
      status: 200,
      async text() {
        return JSON.stringify({
          choices: [{ message: { content: '# 拉片报告\n\n镜头分析完成' } }],
        })
      },
    }
  }

  const res = await callLlm({
    model: { baseUrl: 'https://api.example.com/v1', modelName: 'gpt-4o', apiFormat: 'openai-chat' },
    apiKey: 'sk-super-secret-123',
    systemPrompt: '你是拉片专家',
    userPrompt: '分析视频',
    frames: [{ timestamp: '00:01', dataUrl: 'data:image/jpeg;base64,/9j/4AAQ' }],
    fetchImpl,
  })
  assert.equal(capturedUrl, 'https://api.example.com/v1/chat/completions')
  assert.equal(capturedInit.headers.authorization, 'Bearer sk-super-secret-123')
  const parsedBody = JSON.parse(capturedInit.body)
  assert.equal(parsedBody.model, 'gpt-4o')
  assert.ok(Array.isArray(parsedBody.messages[1].content))
  assert.ok(parsedBody.messages[1].content.some((p) => p.type === 'image_url'))
  assert.ok(res.text.includes('拉片报告'))

  // Secret redaction on error
  await assert.rejects(
    () => callLlm({
      model: { baseUrl: 'https://api.example.com/v1', modelName: 'gpt-4o', apiFormat: 'openai-chat' },
      apiKey: 'sk-super-secret-123',
      userPrompt: 'hi',
      fetchImpl: async () => ({
        ok: false,
        status: 401,
        async text() { return JSON.stringify({ error: { message: 'Invalid key sk-super-secret-123' } }) },
      }),
    }),
    (err) => {
      assert.equal(err.message.includes('sk-super-secret-123'), false)
      assert.ok(err.message.includes('[redacted]'))
      return true
    },
  )
})

test('callLlm gemini sends inline_data for small local video and uses x-goog-api-key on official host', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'dsh-media-llm-'))
  const videoPath = path.join(dir, 'clip.mp4')
  await writeFile(videoPath, Buffer.from('fake-mp4-bytes'))
  try {
    let capturedUrl = ''
    let capturedInit = null
    const fetchImpl = async (url, init) => {
      capturedUrl = url
      capturedInit = init
      return {
        ok: true,
        status: 200,
        async text() {
          return JSON.stringify({
            candidates: [{ content: { parts: [{ text: '# Gemini 拉片结果' }] } }],
          })
        },
      }
    }
    const res = await callLlm({
      model: {
        baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
        modelName: 'gemini-2.5-pro',
        apiFormat: 'gemini',
      },
      apiKey: 'AIza-secret',
      systemPrompt: 'sys',
      userPrompt: 'breakdown this video',
      video: { filePath: videoPath, mimeType: 'video/mp4' },
      videoInputMode: 'auto',
      fetchImpl,
    })
    assert.equal(capturedUrl, 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro:generateContent')
    assert.equal(capturedInit.headers['x-goog-api-key'], 'AIza-secret')
    const body = JSON.parse(capturedInit.body)
    assert.equal(body.contents[0].parts[0].inline_data.mime_type, 'video/mp4')
    assert.equal(res.text, '# Gemini 拉片结果')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('callLlm anthropic formats messages with x-api-key and testModelConnection verifies connectivity', async () => {
  let capturedHeaders = null
  const fetchImpl = async (_url, init) => {
    capturedHeaders = init.headers
    return {
      ok: true,
      status: 200,
      async text() {
        return JSON.stringify({ content: [{ type: 'text', text: 'OK' }] })
      },
    }
  }
  const probe = await testModelConnection({
    model: { baseUrl: 'https://api.anthropic.com/v1', modelName: 'claude-sonnet-4-5', apiFormat: 'anthropic' },
    apiKey: 'sk-ant-123',
    fetchImpl,
  })
  assert.equal(probe.ok, true)
  assert.equal(capturedHeaders['x-api-key'], 'sk-ant-123')
  assert.equal(capturedHeaders['anthropic-version'], '2023-06-01')
})

test('callLlm supports openai-chat native video_url mode and third-party Gemini proxy x-goog-api-key fallback', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'dsh-media-llm-vid-'))
  const videoPath = path.join(dir, 'sample.mp4')
  await writeFile(videoPath, Buffer.from('mp4-data'))
  try {
    let openaiBody = null
    const res1 = await callLlm({
      model: { baseUrl: 'https://qwen-gateway.example/v1', modelName: 'qwen-vl-max', apiFormat: 'openai-chat' },
      apiKey: 'sk-qwen',
      userPrompt: 'breakdown',
      video: { filePath: videoPath, mimeType: 'video/mp4' },
      videoInputMode: 'native-video',
      fetchImpl: async (_url, init) => {
        openaiBody = JSON.parse(init.body)
        return {
          ok: true,
          status: 200,
          async text() { return JSON.stringify({ choices: [{ message: { content: '# Qwen 拉片' } }] }) },
        }
      },
    })
    assert.equal(res1.text, '# Qwen 拉片')
    assert.ok(openaiBody.messages[0].content.some((p) => p.type === 'video_url'))

    let attempts = 0
    const res2 = await callLlm({
      model: { baseUrl: 'https://proxy.example/v1beta', modelName: 'gemini-2.5-pro', apiFormat: 'gemini' },
      apiKey: 'proxy-key',
      userPrompt: 'hello',
      fetchImpl: async (_url, init) => {
        attempts += 1
        if (attempts === 1) {
          assert.equal(init.headers.authorization, 'Bearer proxy-key')
          return { ok: false, status: 401, async text() { return JSON.stringify({ error: 'use x-goog-api-key' }) } }
        }
        assert.equal(init.headers['x-goog-api-key'], 'proxy-key')
        return {
          ok: true,
          status: 200,
          async text() { return JSON.stringify({ candidates: [{ content: { parts: [{ text: 'proxy ok' }] } }] }) },
        }
      },
    })
    assert.equal(attempts, 2)
    assert.equal(res2.text, 'proxy ok')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('callLlm translates Volcengine Ark ModelNotOpen error into an actionable hint', async () => {
  await assert.rejects(
    () => callLlm({
      model: { baseUrl: 'https://ark.cn-beijing.volces.com/api/v3', modelName: 'doubao-seed-2-1-pro-260915', apiFormat: 'openai-chat' },
      apiKey: 'ark-secret-key',
      userPrompt: 'hi',
      fetchImpl: async () => ({
        ok: false,
        status: 404,
        async text() {
          return JSON.stringify({ error: { code: 'ModelNotOpen', message: 'Your account 2108969756 has not activated the model doubao-seed-2-1-pro-260915. Please activate the model service in the Ark Console.' } })
        },
      }),
    }),
    (err) => {
      assert.equal(err.message.includes('ark-secret-key'), false)
      assert.ok(err.message.includes('has not activated the model'))
      assert.ok(err.message.includes('火山方舟控制台开通该模型'))
      assert.ok(err.message.includes('同一账号'))
      return true
    },
  )
})
