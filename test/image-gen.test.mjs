import test from 'node:test'
import assert from 'node:assert/strict'
import { generateAssetImages, sniffImageMediaType } from '../src/image-gen.js'

const TINY_PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00])
const TINY_PNG_B64 = TINY_PNG.toString('base64')

test('sniffImageMediaType identifies PNG, JPEG, and WebP headers', () => {
  assert.equal(sniffImageMediaType(TINY_PNG), 'image/png')
  assert.equal(sniffImageMediaType(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), 'image/jpeg')
  assert.equal(sniffImageMediaType(Buffer.from('RIFFxxxxWEBP')), 'image/webp')
})

test('generateAssetImages supports openai-images with and without reference edits', async () => {
  const calls = []
  const fetchImpl = async (url, init) => {
    calls.push({ url, body: JSON.parse(init.body) })
    return {
      ok: true,
      status: 200,
      async text() { return JSON.stringify({ data: [{ b64_json: TINY_PNG_B64 }] }) },
    }
  }

  const gen = await generateAssetImages({
    model: { baseUrl: 'https://api.openai.com/v1', modelName: 'gpt-image-1', apiFormat: 'openai-images' },
    apiKey: 'sk-test',
    prompt: 'detective character turnaround sheet',
    aspectRatio: '3:2',
    fetchImpl,
  })
  assert.equal(calls[0].url, 'https://api.openai.com/v1/images/generations')
  assert.equal(calls[0].body.size, '1536x1024')
  assert.equal(gen.length, 1)
  assert.equal(gen[0].mime, 'image/png')

  const edit = await generateAssetImages({
    model: { baseUrl: 'https://api.openai.com/v1', modelName: 'gpt-image-1', apiFormat: 'openai-images' },
    apiKey: 'sk-test',
    prompt: '3-view turnaround matching reference',
    references: [`data:image/png;base64,${TINY_PNG_B64}`],
    fetchImpl,
  })
  assert.equal(calls[1].url, 'https://api.openai.com/v1/images/edits')
  assert.equal(calls[1].body.images.length, 1)
  assert.equal(edit.length, 1)
})

test('generateAssetImages supports gemini-image with references and openai-chat-image data URLs', async () => {
  let geminiBody = null
  const geminiRes = await generateAssetImages({
    model: {
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
      modelName: 'gemini-2.5-flash-image-preview',
      apiFormat: 'gemini-image',
    },
    apiKey: 'AIza-img',
    prompt: 'neon rain alley concept art',
    aspectRatio: '16:9',
    references: [`data:image/png;base64,${TINY_PNG_B64}`],
    fetchImpl: async (_url, init) => {
      geminiBody = JSON.parse(init.body)
      return {
        ok: true,
        status: 200,
        async text() {
          return JSON.stringify({
            candidates: [{
              content: {
                parts: [{ inlineData: { mimeType: 'image/png', data: TINY_PNG_B64 } }],
              },
            }],
          })
        },
      }
    },
  })
  assert.equal(geminiBody.contents[0].parts.length, 2)
  assert.equal(geminiBody.generationConfig.imageConfig.aspectRatio, '16:9')
  assert.equal(geminiRes.length, 1)

  const chatRes = await generateAssetImages({
    model: { baseUrl: 'https://gateway.example/v1', modelName: 'nano-banana', apiFormat: 'openai-chat-image' },
    apiKey: 'sk-gw',
    prompt: 'vintage brass pocket watch prop',
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      async text() {
        return JSON.stringify({
          choices: [{
            message: {
              content: `Here is your prop: data:image/png;base64,${TINY_PNG_B64}`,
            },
          }],
        })
      },
    }),
  })
  assert.equal(chatRes.length, 1)
  assert.equal(chatRes[0].data.equals(TINY_PNG), true)
})
