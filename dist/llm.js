import { readFile, stat } from 'node:fs/promises'
import { basename } from 'node:path'

export const LLM_API_FORMATS = Object.freeze([
  'openai-chat',
  'gemini',
  'anthropic',
])

const USER_AGENT = 'dsh-media-dashboard/0.1.0'
const GEMINI_INLINE_LIMIT_BYTES = 18 * 1024 * 1024 // 18 MiB inline threshold; above uses Gemini Files API
const GEMINI_FILE_POLL_INTERVAL_MS = 2000
const GEMINI_FILE_POLL_MAX_ATTEMPTS = 90

export function redactSecret(text, secret) {
  const raw = String(text ?? '')
  if (!secret) return raw
  return raw.replaceAll(secret, '[redacted]')
}

export function trimSlash(url) {
  return String(url ?? '').trim().replace(/\/+$/, '')
}

export function joinEndpoint(baseUrl, suffix) {
  const base = trimSlash(baseUrl)
  if (!base) throw new Error('模型未配置 API Base URL。')
  if (base.endsWith(suffix)) return base
  return `${base}${suffix}`
}

function isAbortError(error) {
  return (error instanceof DOMException && error.name === 'AbortError')
    || (error instanceof Error && error.name === 'AbortError')
}

function extractApiError(payload, status) {
  const code = typeof payload?.error?.code === 'string' ? payload.error.code : ''
  const detail = typeof payload?.error === 'string'
    ? payload.error
    : payload?.error?.message ?? payload?.message ?? payload?.error?.status
  const raw = detail && String(detail).trim()
    ? String(detail).trim()
    : `模型接口返回错误 (HTTP ${status})`
  // Volcengine Ark returns a raw English "ModelNotOpen" error. Translate it into
  // an actionable hint: the account tied to the API key has not activated the
  // model, which is the most common cause of failed requests with Ark.
  if (code === 'ModelNotOpen' || /has not activated the model/i.test(raw)) {
    return `${raw}（提示：当前 API Key 所属账号尚未在火山方舟控制台开通该模型。请确认控制台账号与 API Key 属于同一账号，并在「模型广场 → 开通管理」中开通对应模型；开通后通常需等待几分钟生效。）`
  }
  return raw
}

function decodeDataUrl(value) {
  const match = String(value ?? '').match(/^data:([^;,]+);base64,(.+)$/s)
  if (!match) return null
  return { mimeType: match[1], base64: match[2].replace(/\s+/g, '') }
}

function isGoogleGeminiHost(baseUrl) {
  return /generativelanguage\.googleapis\.com/i.test(String(baseUrl ?? ''))
}

function geminiEndpointUrl(baseUrl, modelName, verb) {
  const base = trimSlash(baseUrl)
  if (!base) throw new Error('Gemini 模型未配置 Base URL。')
  const cleanId = String(modelName || '').replace(/^models\//, '')
  return `${base}/models/${encodeURIComponent(cleanId)}:${verb}`
}

function geminiUploadBaseUrl(baseUrl) {
  const parsed = new URL(trimSlash(baseUrl))
  // Replace `/v1beta` or `/v1` prefix with `/upload/v1beta` (or `/upload${pathname}`)
  const cleanPath = parsed.pathname.replace(/\/+$/, '') || '/v1beta'
  const uploadPath = cleanPath.startsWith('/upload/') ? cleanPath : `/upload${cleanPath}`
  return `${parsed.origin}${uploadPath}/files`
}

async function parseResponseJson(response, signal) {
  const text = await response.text()
  if (signal?.aborted) {
    const err = new Error('请求已取消。')
    err.name = 'AbortError'
    throw err
  }
  try {
    return JSON.parse(text)
  } catch {
    return { message: text.slice(0, 400) }
  }
}

async function sleep(ms, signal) {
  await new Promise((resolve, reject) => {
    if (signal?.aborted) {
      const err = new Error('请求已取消。')
      err.name = 'AbortError'
      reject(err)
      return
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    const onAbort = () => {
      clearTimeout(timer)
      const err = new Error('请求已取消。')
      err.name = 'AbortError'
      reject(err)
    }
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

async function uploadToGeminiFilesApi({ baseUrl, apiKey, videoPath, mimeType, signal, fetchImpl, onStage }) {
  onStage?.('uploading-model', '正在上传视频至 Gemini Files API…')
  const fileBuffer = await readFile(videoPath)
  const displayName = basename(videoPath)
  const startUrl = geminiUploadBaseUrl(baseUrl)
  const authHeaders = isGoogleGeminiHost(baseUrl)
    ? (apiKey ? { 'x-goog-api-key': apiKey } : {})
    : (apiKey ? { 'x-goog-api-key': apiKey, authorization: `Bearer ${apiKey}` } : {})

  const startRes = await fetchImpl(startUrl, {
    method: 'POST',
    headers: {
      ...authHeaders,
      'x-goog-upload-protocol': 'resumable',
      'x-goog-upload-command': 'start',
      'x-goog-upload-header-content-length': String(fileBuffer.length),
      'x-goog-upload-header-content-type': mimeType,
      'content-type': 'application/json',
      'user-agent': USER_AGENT,
    },
    body: JSON.stringify({ file: { display_name: displayName } }),
    signal,
  })
  if (!startRes.ok) {
    const payload = await parseResponseJson(startRes, signal)
    throw new Error(`Gemini 文件上传初始化失败：${extractApiError(payload, startRes.status)}`)
  }
  const uploadUrl = startRes.headers.get('x-goog-upload-url')
  if (!uploadUrl) {
    throw new Error('Gemini 文件上传服务未返回上传地址（x-goog-upload-url）。')
  }

  const uploadRes = await fetchImpl(uploadUrl, {
    method: 'POST',
    headers: {
      'content-length': String(fileBuffer.length),
      'x-goog-upload-offset': '0',
      'x-goog-upload-command': 'upload, finalize',
      'user-agent': USER_AGENT,
    },
    body: fileBuffer,
    signal,
  })
  const uploadPayload = await parseResponseJson(uploadRes, signal)
  if (!uploadRes.ok) {
    throw new Error(`Gemini 视频上传失败：${extractApiError(uploadPayload, uploadRes.status)}`)
  }

  let fileMeta = uploadPayload?.file || uploadPayload
  const fileName = fileMeta?.name
  let fileUri = fileMeta?.uri
  if (!fileUri) throw new Error('Gemini 文件上传完成，但未返回 file.uri。')

  // Poll until file state is ACTIVE (videos require server-side processing on Gemini).
  let attempts = 0
  while (fileMeta?.state === 'PROCESSING' && fileName && attempts < GEMINI_FILE_POLL_MAX_ATTEMPTS) {
    attempts += 1
    onStage?.('processing-video', `Gemini 服务端正在解析视频（第 ${attempts} 次检查）…`)
    await sleep(GEMINI_FILE_POLL_INTERVAL_MS, signal)
    const statusUrl = `${trimSlash(baseUrl)}/${fileName}`
    const pollRes = await fetchImpl(statusUrl, {
      method: 'GET',
      headers: { ...authHeaders, 'user-agent': USER_AGENT },
      signal,
    })
    if (pollRes.ok) {
      const pollData = await parseResponseJson(pollRes, signal)
      fileMeta = pollData?.file || pollData
      fileUri = fileMeta?.uri || fileUri
    }
  }
  if (fileMeta?.state === 'FAILED') {
    throw new Error('Gemini 服务端视频解析失败，请检查视频编码格式（推荐 H.264 MP4）。')
  }
  if (fileMeta?.state === 'PROCESSING') {
    throw new Error('Gemini 服务端视频解析超时，请稍后重试或改用浏览器抽帧模式。')
  }

  const cleanup = async () => {
    if (!fileName) return
    const deleteUrl = `${trimSlash(baseUrl)}/${fileName}`
    await fetchImpl(deleteUrl, { method: 'DELETE', headers: authHeaders }).catch(() => {})
  }

  return { fileUri, mimeType: fileMeta?.mimeType || mimeType, cleanup }
}

function extractOpenAiText(payload) {
  const choice = payload?.choices?.[0]
  const content = choice?.message?.content
  if (typeof content === 'string') return content
  if (Array.isArray(content)) {
    return content
      .map((part) => (typeof part === 'string' ? part : (part?.type === 'text' ? part.text : '')))
      .filter(Boolean)
      .join('\n')
  }
  if (typeof payload?.output_text === 'string') return payload.output_text
  return ''
}

function extractGeminiText(payload) {
  const parts = payload?.candidates?.[0]?.content?.parts
  if (Array.isArray(parts)) {
    return parts.map((p) => (typeof p?.text === 'string' ? p.text : '')).filter(Boolean).join('\n')
  }
  return extractOpenAiText(payload)
}

function extractAnthropicText(payload) {
  const blocks = payload?.content
  if (Array.isArray(blocks)) {
    return blocks
      .filter((b) => b?.type === 'text' && typeof b.text === 'string')
      .map((b) => b.text)
      .join('\n')
  }
  return ''
}

async function callOpenAiChat({
  model,
  apiKey,
  systemPrompt,
  userPrompt,
  video,
  frames,
  videoInputMode,
  temperature,
  maxTokens,
  signal,
  fetchImpl,
  onStage,
}) {
  const url = joinEndpoint(model.baseUrl, '/chat/completions')
  const messages = []
  if (systemPrompt) messages.push({ role: 'system', content: systemPrompt })

  const hasFrames = Array.isArray(frames) && frames.length > 0
  const useNativeVideo = Boolean(video?.filePath) && (videoInputMode === 'native-video' || (!hasFrames && videoInputMode === 'auto'))

  if (useNativeVideo) {
    onStage?.('preparing-video', '正在读取并编码视频文件…')
    const fileBuf = await readFile(video.filePath)
    const mime = video.mimeType || 'video/mp4'
    const dataUrl = `data:${mime};base64,${fileBuf.toString('base64')}`
    messages.push({
      role: 'user',
      content: [
        { type: 'text', text: userPrompt },
        { type: 'video_url', video_url: { url: dataUrl } },
      ],
    })
  } else if (hasFrames) {
    const content = [{ type: 'text', text: userPrompt }]
    for (const frame of frames) {
      if (frame.timestamp) {
        content.push({ type: 'text', text: `[关键帧时间点 ${frame.timestamp}]` })
      }
      content.push({
        type: 'image_url',
        image_url: { url: frame.dataUrl, detail: 'auto' },
      })
    }
    messages.push({ role: 'user', content })
  } else {
    messages.push({ role: 'user', content: userPrompt })
  }

  const headers = {
    'content-type': 'application/json',
    accept: 'application/json',
    'user-agent': USER_AGENT,
  }
  if (apiKey) headers.authorization = `Bearer ${apiKey}`

  const body = {
    model: model.modelName,
    messages,
    ...(typeof temperature === 'number' ? { temperature } : {}),
    ...(typeof maxTokens === 'number' ? { max_tokens: maxTokens } : {}),
  }

  onStage?.('analyzing', '正在等待模型返回结果（后台运行中）…')
  let response
  try {
    response = await fetchImpl(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal,
    })
  } catch (error) {
    if (signal?.aborted || isAbortError(error)) throw error
    throw new Error(`请求模型失败：${redactSecret(error?.message || error, apiKey)}`)
  }
  const payload = await parseResponseJson(response, signal)
  if (!response.ok) {
    throw new Error(redactSecret(extractApiError(payload, response.status), apiKey))
  }
  const text = extractOpenAiText(payload).trim()
  if (!text) throw new Error('模型未返回有效文本内容。')
  return { text, usage: payload?.usage || null }
}

async function callGemini({
  model,
  apiKey,
  systemPrompt,
  userPrompt,
  video,
  frames,
  videoInputMode,
  temperature,
  maxTokens,
  signal,
  fetchImpl,
  onStage,
}) {
  const url = geminiEndpointUrl(model.baseUrl, model.modelName, 'generateContent')
  const parts = []
  let uploadedCleanup = null

  const hasFrames = Array.isArray(frames) && frames.length > 0
  const useNativeVideo = Boolean(video?.filePath) && videoInputMode !== 'keyframes'

  try {
    if (useNativeVideo) {
      const info = await stat(video.filePath)
      const mime = video.mimeType || 'video/mp4'
      if (info.size <= GEMINI_INLINE_LIMIT_BYTES) {
        onStage?.('preparing-video', '正在读取并编码视频文件…')
        const buf = await readFile(video.filePath)
        parts.push({ inline_data: { mime_type: mime, data: buf.toString('base64') } })
      } else {
        const uploaded = await uploadToGeminiFilesApi({
          baseUrl: model.baseUrl,
          apiKey,
          videoPath: video.filePath,
          mimeType: mime,
          signal,
          fetchImpl,
          onStage,
        })
        uploadedCleanup = uploaded.cleanup
        parts.push({ file_data: { mime_type: uploaded.mimeType, file_uri: uploaded.fileUri } })
      }
      parts.push({ text: userPrompt })
    } else if (hasFrames) {
      parts.push({ text: userPrompt })
      for (const frame of frames) {
        if (frame.timestamp) parts.push({ text: `[关键帧时间点 ${frame.timestamp}]` })
        const decoded = decodeDataUrl(frame.dataUrl)
        if (decoded) {
          parts.push({ inline_data: { mime_type: decoded.mimeType, data: decoded.base64 } })
        }
      }
    } else {
      parts.push({ text: userPrompt })
    }

    const body = {
      ...(systemPrompt ? { system_instruction: { parts: [{ text: systemPrompt }] } } : {}),
      contents: [{ role: 'user', parts }],
      generationConfig: {
        ...(typeof temperature === 'number' ? { temperature } : {}),
        ...(typeof maxTokens === 'number' ? { maxOutputTokens: maxTokens } : {}),
      },
    }

    const makeHeaders = (useGoogleHeader) => {
      const h = {
        'content-type': 'application/json',
        accept: 'application/json',
        'user-agent': USER_AGENT,
      }
      if (apiKey) {
        if (useGoogleHeader) h['x-goog-api-key'] = apiKey
        else h.authorization = `Bearer ${apiKey}`
      }
      return h
    }

    onStage?.('analyzing', '正在等待 Gemini 返回结果（后台运行中）…')
    const googleHost = isGoogleGeminiHost(model.baseUrl)
    let response = await fetchImpl(url, {
      method: 'POST',
      headers: makeHeaders(googleHost),
      body: JSON.stringify(body),
      signal,
    })

    // Some third-party Gemini proxies expect x-goog-api-key instead of Bearer auth.
    if (!googleHost && (response.status === 401 || response.status === 403) && apiKey) {
      response = await fetchImpl(url, {
        method: 'POST',
        headers: makeHeaders(true),
        body: JSON.stringify(body),
        signal,
      })
    }

    const payload = await parseResponseJson(response, signal)
    if (!response.ok) {
      throw new Error(redactSecret(extractApiError(payload, response.status), apiKey))
    }
    const text = extractGeminiText(payload).trim()
    if (!text) throw new Error('Gemini 模型未返回有效文本内容。')
    return { text, usage: payload?.usageMetadata || null }
  } catch (error) {
    if (signal?.aborted || isAbortError(error)) throw error
    throw new Error(redactSecret(error?.message || String(error), apiKey))
  } finally {
    if (uploadedCleanup) await uploadedCleanup()
  }
}

async function callAnthropic({
  model,
  apiKey,
  systemPrompt,
  userPrompt,
  frames,
  temperature,
  maxTokens = 8192,
  signal,
  fetchImpl,
  onStage,
}) {
  const url = joinEndpoint(model.baseUrl, '/messages')
  const hasFrames = Array.isArray(frames) && frames.length > 0
  let content
  if (hasFrames) {
    content = [{ type: 'text', text: userPrompt }]
    for (const frame of frames) {
      if (frame.timestamp) content.push({ type: 'text', text: `[关键帧时间点 ${frame.timestamp}]` })
      const decoded = decodeDataUrl(frame.dataUrl)
      if (decoded) {
        content.push({
          type: 'image',
          source: { type: 'base64', media_type: decoded.mimeType, data: decoded.base64 },
        })
      }
    }
  } else {
    content = userPrompt
  }

  const headers = {
    'content-type': 'application/json',
    accept: 'application/json',
    'anthropic-version': '2023-06-01',
    'user-agent': USER_AGENT,
  }
  if (apiKey) headers['x-api-key'] = apiKey

  const body = {
    model: model.modelName,
    max_tokens: maxTokens,
    ...(systemPrompt ? { system: systemPrompt } : {}),
    ...(typeof temperature === 'number' ? { temperature } : {}),
    messages: [{ role: 'user', content }],
  }

  onStage?.('analyzing', '正在等待模型返回结果（后台运行中）…')
  let response
  try {
    response = await fetchImpl(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal,
    })
  } catch (error) {
    if (signal?.aborted || isAbortError(error)) throw error
    throw new Error(`请求 Anthropic 接口失败：${redactSecret(error?.message || error, apiKey)}`)
  }
  const payload = await parseResponseJson(response, signal)
  if (!response.ok) {
    throw new Error(redactSecret(extractApiError(payload, response.status), apiKey))
  }
  const text = extractAnthropicText(payload).trim()
  if (!text) throw new Error('Anthropic 模型未返回有效文本内容。')
  return { text, usage: payload?.usage || null }
}

export async function callLlm({
  model,
  apiKey = '',
  systemPrompt = '',
  userPrompt = '',
  video = null,
  frames = [],
  videoInputMode = 'auto',
  temperature,
  maxTokens,
  signal,
  fetchImpl = globalThis.fetch,
  onStage,
}) {
  if (!model || !model.baseUrl || !model.modelName) {
    throw new Error('模型配置不完整（缺少 Base URL 或 Model Name）。')
  }
  const format = String(model.apiFormat || 'openai-chat')
  if (format === 'gemini' || format === 'gemini-image') {
    return callGemini({ model, apiKey, systemPrompt, userPrompt, video, frames, videoInputMode, temperature, maxTokens, signal, fetchImpl, onStage })
  }
  if (format === 'anthropic') {
    return callAnthropic({ model, apiKey, systemPrompt, userPrompt, frames, temperature, maxTokens, signal, fetchImpl, onStage })
  }
  return callOpenAiChat({ model, apiKey, systemPrompt, userPrompt, video, frames, videoInputMode, temperature, maxTokens, signal, fetchImpl, onStage })
}

export async function testModelConnection({ model, apiKey = '', signal, fetchImpl = globalThis.fetch }) {
  const started = Date.now()
  const format = String(model?.apiFormat || 'openai-chat')
  if (format === 'openai-images' || format === 'xai-images') {
    // Check /models endpoint when available, otherwise validate base URL reachability.
    const url = joinEndpoint(model.baseUrl, '/models')
    const headers = { accept: 'application/json', 'user-agent': USER_AGENT }
    if (apiKey) headers.authorization = `Bearer ${apiKey}`
    const response = await fetchImpl(url, { method: 'GET', headers, signal })
    const elapsedMs = Date.now() - started
    if (response.ok) {
      return { ok: true, elapsedMs, message: `连通成功 (${elapsedMs}ms)` }
    }
    if (response.status === 401 || response.status === 403) {
      throw new Error(`鉴权失败 (HTTP ${response.status})，请检查 API Key。`)
    }
    return { ok: true, elapsedMs, message: `端点可达 (HTTP ${response.status}, ${elapsedMs}ms)` }
  }

  const res = await callLlm({
    model,
    apiKey,
    userPrompt: 'Reply with OK only.',
    maxTokens: 16,
    temperature: 0,
    signal,
    fetchImpl,
  })
  const elapsedMs = Date.now() - started
  return {
    ok: true,
    elapsedMs,
    reply: res.text.slice(0, 80),
    message: `连通成功 (${elapsedMs}ms)：${res.text.slice(0, 40)}`,
  }
}
