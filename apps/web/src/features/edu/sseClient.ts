import { API_BASE, ApiError, getAuthHeaders } from './apiClient'

export interface SseEvent {
  event: string
  data: unknown
}

export async function streamSsePost<TDone>(
  path: string,
  body: object,
  handlers: {
    onEvent?: ((event: string, data: Record<string, unknown>) => void) | undefined
    signal?: AbortSignal | undefined
  } = {},
): Promise<TDone> {
  const response = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
      ...getAuthHeaders(),
    },
    body: JSON.stringify(body),
    ...(handlers.signal ? { signal: handlers.signal } : {}),
  })

  if (!response.ok) {
    let message = `Streaming request failed (${response.status})`
    try {
      const errBody = (await response.json()) as { detail?: string | { message?: string }; message?: string }
      if (typeof errBody.detail === 'string') message = errBody.detail
      else if (errBody.detail?.message) message = errBody.detail.message
      else if (errBody.message) message = errBody.message
    } catch {
      /* ignore non-JSON error body */
    }
    throw new ApiError(response.status, message)
  }

  if (!response.body) {
    throw new ApiError(500, 'Browser stream body unavailable')
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let donePayload: TDone | undefined
  let streamError: string | null = null

  const processBlock = (rawBlock: string) => {
    const lines = rawBlock.split(/\r?\n/)
    let eventName = 'message'
    const dataLines: string[] = []
    for (const line of lines) {
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim()
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim())
      }
    }
    if (dataLines.length === 0) return
    const rawData = dataLines.join('\n')
    let parsed: Record<string, unknown>
    try {
      parsed = JSON.parse(rawData) as Record<string, unknown>
    } catch {
      parsed = { raw: rawData }
    }
    handlers.onEvent?.(eventName, parsed)
    if (eventName === 'done') {
      donePayload = parsed as unknown as TDone
    } else if (eventName === 'error') {
      streamError = typeof parsed.detail === 'string' ? parsed.detail : 'Stream failed'
    }
  }

  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const blocks = buffer.split(/\r?\n\r?\n/)
      buffer = blocks.pop() ?? ''
      for (const block of blocks) {
        if (block.trim()) processBlock(block)
      }
    }
    if (buffer.trim()) {
      processBlock(buffer)
    }
  } finally {
    reader.releaseLock()
  }

  if (streamError) {
    throw new ApiError(502, streamError)
  }
  if (donePayload === undefined) {
    throw new ApiError(502, 'Stream ended before completion')
  }
  return donePayload
}
