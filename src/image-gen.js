import { joinEndpoint, redactSecret, trimSlash } from './llm.js'

export const IMAGE_API_FORMATS = Object.freeze([
  'openai-images',
  'xai-images',
  'gemini-image',
  'openai-chat-image',
])

const IMAGE_MEDIA_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']
const USER_AGENT = 'dsh-media-dashboard/0.1.0'

const ASPECT_TO_SIZE = {
  '1:1': '1024x1024',
  '16:9': '1536x1024',
  '3:2': '1536x1024',
  '2.39:1': '1536x1024',
  '4:3': '1536x1024',
  '9:16': '1024x1536',
  '2:3': '1024x1536',
  '3:4': '1024x1536',
}

const SIZE_TO_ASPECT = {
  '1024x1024': '1:1',
  '1536x1024': '3:2',
  '1024x1536': '2:3',
  '1792x1024': '16:9',
  '1024x1792': '9:16',
  auto: '1:1',
}

const GROK_QUALITY = {
  low: 'low',
  medium: 'medium',
  high: 'medium',
  auto: undefined,
}

export function sniffImageMediaType(data) {
  if (data.length >= 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) return 'image/jpeg'
  if (data.length >= 12 && data.toString('latin1', 0, 4) === 'RIFF' && data.toString('latin1', 8, 12) === 'WEBP') {
    return 'image/webp'
  }
  const gifHeader = data.length >= 6 ? data.toString('latin1', 0, 6) : ''
  if (gifHeader === 'GIF87a' || gifHeader === 'GIF89a') return 'image/gif'
  return 'image/png'
}

function decodeDataUrl(value) {
  const match = String(value ?? '').match(/^data:([^;,]+);base64,(.+)$/s)
  if (!match) return null
  return { mime: match[1], data: Buffer.from(match[2].replace(/\s+/g, ''), 'base64') }
}

function pushImage(out, data, mime) {
  if (!data || data.length === 0) return
  out.push({
    data,
    mime: mime && IMAGE_MEDIA_TYPES.includes(mime) ? mime : sniffImageMediaType(data),
  })
}

function collectOpenAiImages(payload, out) {
  const entries = Array.isArray(payload?.data) ? payload.data : []
  for (const entry of entries) {
    if (typeof entry !== 'object' || entry === null) continue
    if (typeof entry.b64_json === 'string' && entry.b64_json.length > 0) {
      pushImage(out, Buffer.from(entry.b64_json, 'base64'), 'image/png')
      continue
    }
    if (typeof entry.url === 'string' && entry.url.length > 0) {
      out.push({ url: entry.url, mime: 'image/png' })
    }
  }
}

function collectGeminiImages(payload, out) {
  const candidates = Array.isArray(payload?.candidates) ? payload.candidates : []
  for (const candidate of candidates) {
    const parts = candidate?.content?.parts
    if (!Array.isArray(parts)) continue
    for (const part of parts) {
      const inline = part?.inlineData ?? part?.inline_data
      if (inline && typeof inline.data === 'string' && inline.data.length > 0) {
        pushImage(out, Buffer.from(inline.data, 'base64'), inline.mimeType ?? inline.mime_type)
      }
    }
  }
  const predictions = Array.isArray(payload?.predictions) ? payload.predictions : []
  for (const prediction of predictions) {
    const b64 = prediction?.bytesBase64Encoded ?? prediction?.bytes_base64_encoded
    if (typeof b64 === 'string' && b64.length > 0) {
      pushImage(out, Buffer.from(b64, 'base64'), prediction?.mimeType)
    }
  }
}

function collectChatImages(payload, out) {
  const choices = Array.isArray(payload?.choices) ? payload.choices : []
  for (const choice of choices) {
    const message = choice?.message ?? {}
    const images = Array.isArray(message.images) ? message.images : []
    for (const image of images) {
      const url = image?.image_url?.url ?? image?.url
      if (typeof url !== 'string' || url.length === 0) continue
      const decoded = decodeDataUrl(url)
      if (decoded) pushImage(out, decoded.data, decoded.mime)
      else out.push({ url, mime: 'image/png' })
    }
    const content = message.content
    if (Array.isArray(content)) {
      for (const part of content) {
        if (part?.type === 'image_url' && typeof part?.image_url?.url === 'string') {
          const decoded = decodeDataUrl(part.image_url.url)
          if (decoded) pushImage(out, decoded.data, decoded.mime)
          else out.push({ url: part.image_url.url, mime: 'image/png' })
        } else if (part?.inline_data?.data) {
          pushImage(out, Buffer.from(part.inline_data.data, 'base64'), part.inline_data.mime_type)
        }
      }
    } else if (typeof content === 'string') {
      const dataMatch = content.match(/data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)/)
      if (dataMatch) {
        pushImage(out, Buffer.from(dataMatch[2].replace(/\s+/g, ''), 'base64'), dataMatch[1])
      } else {
        const mdImageMatch = content.match(/!\[[^\]]*\]\((https?:\/\/[^\s)]+)\)/)
        if (mdImageMatch) out.push({ url: mdImageMatch[1], mime: 'image/png' })
      }
    }
  }
}

async function materializeImages(raw, signal, fetchImpl) {
  const images = []
  for (const item of raw) {
    if (item.data) {
      images.push({ data: item.data, mime: item.mime ?? sniffImageMediaType(item.data) })
      continue
    }
    if (item.url) {
      const decoded = decodeDataUrl(item.url)
      if (decoded) {
        images.push({ data: decoded.data, mime: decoded.mime })
        continue
      }
      const response = await fetchImpl(item.url, { redirect: 'follow', signal })
      if (!response.ok) throw new Error(`下载生成图片失败 (HTTP ${response.status})`)
      const data = Buffer.from(await response.arrayBuffer())
      images.push({ data, mime: sniffImageMediaType(data) })
    }
  }
  if (images.length === 0) throw new Error('生图模型响应中未包含图片数据，请检查所选模型和协议格式。')
  return images
}

function errorOf(payload, status) {
  const detail = typeof payload?.error === 'string'
    ? payload.error
    : payload?.error?.message ?? payload?.message ?? payload?.error?.status
  return detail && String(detail).trim() ? String(detail).trim() : `生图 API 返回错误 (HTTP ${status})`
}

async function postJson(url, { apiKey, body, signal, googleHost, fetchImpl }) {
  const makeHeaders = (useGoogleHeader) => {
    const headers = {
      'content-type': 'application/json',
      accept: 'application/json',
      'user-agent': USER_AGENT,
    }
    if (apiKey) {
      if (useGoogleHeader) headers['x-goog-api-key'] = apiKey
      else headers.authorization = `Bearer ${apiKey}`
    }
    return headers
  }

  let response = await fetchImpl(url, {
    method: 'POST',
    headers: makeHeaders(Boolean(googleHost)),
    body: JSON.stringify(body),
    signal,
  })
  if (googleHost === false && (response.status === 401 || response.status === 403) && apiKey) {
    response = await fetchImpl(url, {
      method: 'POST',
      headers: makeHeaders(true),
      body: JSON.stringify(body),
      signal,
    })
  }

  const text = await response.text()
  let payload
  try {
    payload = JSON.parse(text)
  } catch {
    payload = { message: text.slice(0, 400) }
  }
  if (!response.ok) {
    throw new Error(redactSecret(errorOf(payload, response.status), apiKey))
  }
  return payload
}

function resolveSize(size, aspectRatio) {
  if (size && size !== 'auto') return size
  if (aspectRatio && ASPECT_TO_SIZE[aspectRatio]) return ASPECT_TO_SIZE[aspectRatio]
  return '1024x1024'
}

function resolveAspect(aspectRatio, size) {
  if (aspectRatio && /^\d+:\d+$/.test(aspectRatio)) return aspectRatio
  if (size && SIZE_TO_ASPECT[size]) return SIZE_TO_ASPECT[size]
  return '1:1'
}

function geminiUrl(baseUrl, modelName, verb) {
  const base = trimSlash(baseUrl)
  const id = String(modelName || '').replace(/^models\//, '')
  return `${base}/models/${encodeURIComponent(id)}:${verb}`
}

async function generateOpenAiImages({ model, apiKey, prompt, size, quality, aspectRatio, references, signal, fetchImpl }) {
  const editing = Array.isArray(references) && references.length > 0
  const url = joinEndpoint(model.baseUrl, editing ? '/images/edits' : '/images/generations')
  const resolvedSize = resolveSize(size, aspectRatio)
  const body = {
    model: model.modelName,
    prompt: prompt.trim(),
    n: 1,
    ...(resolvedSize === 'auto' ? {} : { size: resolvedSize }),
    ...(quality && quality !== 'auto' ? { quality } : {}),
    response_format: 'b64_json',
    ...(editing ? { images: references.map((image_url) => ({ image_url })) } : {}),
  }
  let payload
  try {
    payload = await postJson(url, { apiKey, body, signal, fetchImpl })
  } catch (error) {
    if (!/response_format/i.test(String(error?.message ?? error))) throw error
    const { response_format: _omit, ...rest } = body
    payload = await postJson(url, { apiKey, body: rest, signal, fetchImpl })
  }
  const raw = []
  collectOpenAiImages(payload, raw)
  return materializeImages(raw, signal, fetchImpl)
}

async function generateXaiImages({ model, apiKey, prompt, size, quality, aspectRatio, references, signal, fetchImpl }) {
  const editing = Array.isArray(references) && references.length > 0
  const url = joinEndpoint(model.baseUrl, editing ? '/images/edits' : '/images/generations')
  const grokQuality = GROK_QUALITY[quality]
  const body = {
    model: model.modelName,
    prompt: prompt.trim(),
    response_format: 'b64_json',
    aspect_ratio: resolveAspect(aspectRatio, size),
    ...(grokQuality ? { quality: grokQuality } : {}),
    ...(editing
      ? references.length === 1
        ? { image: { type: 'image_url', url: references[0] } }
        : { images: references.map((u) => ({ type: 'image_url', url: u })) }
      : {}),
  }
  const payload = await postJson(url, { apiKey, body, signal, fetchImpl })
  const raw = []
  collectOpenAiImages(payload, raw)
  return materializeImages(raw, signal, fetchImpl)
}

async function generateGeminiImage({ model, apiKey, prompt, size, aspectRatio, references, signal, fetchImpl }) {
  const googleHost = /generativelanguage\.googleapis\.com/i.test(model.baseUrl)
  const resolvedAspect = resolveAspect(aspectRatio, size)
  if (/imagen/i.test(model.modelName)) {
    const url = geminiUrl(model.baseUrl, model.modelName, 'predict')
    const payload = await postJson(url, {
      apiKey,
      googleHost,
      signal,
      fetchImpl,
      body: {
        instances: [{ prompt: prompt.trim() }],
        parameters: {
          sampleCount: 1,
          aspectRatio: resolvedAspect,
        },
      },
    })
    const raw = []
    collectGeminiImages(payload, raw)
    return materializeImages(raw, signal, fetchImpl)
  }

  const parts = [{ text: prompt.trim() }]
  if (Array.isArray(references)) {
    for (const dataUrl of references) {
      const decoded = decodeDataUrl(dataUrl)
      if (!decoded) continue
      parts.push({ inline_data: { mime_type: decoded.mime, data: decoded.data.toString('base64') } })
    }
  }
  const url = geminiUrl(model.baseUrl, model.modelName, 'generateContent')
  const payload = await postJson(url, {
    apiKey,
    googleHost,
    signal,
    fetchImpl,
    body: {
      contents: [{ role: 'user', parts }],
      generationConfig: {
        responseModalities: ['TEXT', 'IMAGE'],
        imageConfig: { aspectRatio: resolvedAspect },
      },
    },
  })
  const raw = []
  collectGeminiImages(payload, raw)
  if (raw.length === 0) collectChatImages(payload, raw)
  return materializeImages(raw, signal, fetchImpl)
}

async function generateChatImage({ model, apiKey, prompt, references, signal, fetchImpl }) {
  const url = joinEndpoint(model.baseUrl, '/chat/completions')
  const hasRefs = Array.isArray(references) && references.length > 0
  const content = hasRefs
    ? [
        { type: 'text', text: prompt.trim() },
        ...references.map((image_url) => ({ type: 'image_url', image_url: { url: image_url } })),
      ]
    : prompt.trim()
  const payload = await postJson(url, {
    apiKey,
    signal,
    fetchImpl,
    body: {
      model: model.modelName,
      messages: [{ role: 'user', content }],
      max_tokens: 4096,
    },
  })
  const raw = []
  collectChatImages(payload, raw)
  collectOpenAiImages(payload, raw)
  collectGeminiImages(payload, raw)
  return materializeImages(raw, signal, fetchImpl)
}

export async function generateAssetImages({
  model,
  apiKey = '',
  prompt,
  negativePrompt = '',
  size = 'auto',
  quality = 'auto',
  aspectRatio = '',
  references = [],
  signal,
  fetchImpl = globalThis.fetch,
}) {
  if (!model || !model.baseUrl || !model.modelName) {
    throw new Error('生图模型配置不完整（缺少 Base URL 或 Model Name）。')
  }
  const cleanPrompt = String(prompt ?? '').trim()
  if (!cleanPrompt) throw new Error('生图提示词不能为空。')
  const fullPrompt = negativePrompt && negativePrompt.trim()
    ? `${cleanPrompt}\n\nAvoid / Negative elements: ${negativePrompt.trim()}`
    : cleanPrompt

  const format = String(model.apiFormat || 'openai-images')
  const args = { model, apiKey, prompt: fullPrompt, size, quality, aspectRatio, references, signal, fetchImpl }

  if (format === 'openai-images') return generateOpenAiImages(args)
  if (format === 'xai-images') return generateXaiImages(args)
  if (format === 'gemini-image' || format === 'gemini') return generateGeminiImage(args)
  if (format === 'openai-chat-image' || format === 'openai-chat') return generateChatImage(args)
  return generateOpenAiImages(args)
}
