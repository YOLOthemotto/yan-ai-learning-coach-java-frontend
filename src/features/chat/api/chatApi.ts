import { EventSourceParserStream } from 'eventsource-parser/stream'
import type { CoachMode } from '../types'
import type { KnowledgeCitation } from '@/features/knowledge/types'

const apiBaseUrl = (import.meta.env?.VITE_API_BASE_URL || '/api').replace(/\/$/, '')

export class ChatApiError extends Error {
  readonly requestId?: string
  readonly code?: number

  constructor(message: string, requestId?: string, code?: number) {
    super(message)
    this.name = 'ChatApiError'
    this.requestId = requestId
    this.code = code
  }
}

function problemError(payload: unknown, fallback: string, requestId?: string) {
  const problem = payload && typeof payload === 'object' ? payload : {}
  return new ChatApiError(
    'detail' in problem && typeof problem.detail === 'string' && problem.detail.trim() ? problem.detail : fallback,
    'requestId' in problem && typeof problem.requestId === 'string' ? problem.requestId : requestId,
    'code' in problem && typeof problem.code === 'number' ? problem.code : undefined,
  )
}

export async function streamChatMessage(
  message: string,
  signal: AbortSignal,
  onDelta: (content: string) => void,
  conversationId?: string,
  mode?: CoachMode,
  knowledgeBaseId?: string,
  onSources?: (sources: KnowledgeCitation[]) => void,
) {
  let response: Response
  const endpoint = conversationId
    ? `/v1/conversations/${encodeURIComponent(conversationId)}/messages/stream`
    : '/v1/chat/stream'
  try {
    response = await fetch(`${apiBaseUrl}${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream, application/problem+json',
      },
      body: JSON.stringify({ message, mode, knowledgeBaseId }),
      signal,
    })
  } catch {
    signal.throwIfAborted()
    throw new ChatApiError('无法连接学习教练服务，请确认 Java 后端已启动。')
  }

  signal.throwIfAborted()
  if (!response.ok) {
    const problem: unknown = await response.json().catch(() => null)
    signal.throwIfAborted()
    throw problemError(problem, `提问失败（HTTP ${response.status}），请稍后重试。`)
  }
  if (!response.body || response.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'text/event-stream') {
    void response.body?.cancel().catch(() => {})
    throw new ChatApiError('服务没有返回回答流，请稍后重试。')
  }

  // 字符和 SSE 事件都可能跨网络分块，先连续解码，再按空行分帧。
  const reader = response.body
    .pipeThrough(new TextDecoderStream('utf-8', { fatal: true }), { signal })
    .pipeThrough(new EventSourceParserStream({ onError: 'terminate' }))
    .getReader()
  let requestId: string | undefined
  let hasContent = false
  try {
    while (true) {
      const { done, value } = await reader.read()
      // 停止时队列中可能已有完整事件，不能再交给界面。
      signal.throwIfAborted()
      if (done) throw new ChatApiError('连接提前结束，回答不完整。请重试。', requestId)

      const payload: unknown = JSON.parse(value.data)
      if (!payload || typeof payload !== 'object') throw new SyntaxError()
      switch (value.event) {
        case 'message_start':
          if (requestId || !('requestId' in payload) || typeof payload.requestId !== 'string' || !payload.requestId.trim()) {
            throw new SyntaxError()
          }
          requestId = payload.requestId
          break
        case 'message_delta':
          if (!requestId || !('content' in payload) || typeof payload.content !== 'string') throw new SyntaxError()
          hasContent ||= Boolean(payload.content.trim())
          onDelta(payload.content)
          break
        case 'message_sources': {
          if (!requestId || !('sources' in payload) || !Array.isArray(payload.sources)) throw new SyntaxError()
          const sources = payload.sources.map((source) => parseCitation(source))
          onSources?.(sources)
          break
        }
        case 'message_completed':
          if (!requestId || !('finishReason' in payload) || payload.finishReason !== 'stop') throw new SyntaxError()
          if (!hasContent) throw new ChatApiError('没有收到回答内容，请重试。', requestId)
          return
        case 'message_error':
          throw problemError(payload, '生成回答时发生错误，请重试。', requestId)
        default:
          throw new SyntaxError()
      }
    }

    function parseCitation(payload: unknown): KnowledgeCitation {
      if (!payload || typeof payload !== 'object') throw new SyntaxError()
      const source = payload as Record<string, unknown>
      const documentId = requireString(source.documentId)
      const chunkId = requireString(source.chunkId)
      const title = requireString(source.title)
      const sourceName = requireString(source.sourceName)
      const sectionTitle = requireString(source.sectionTitle)
      const chunkIndex = requireNumber(source.chunkIndex)
      const score = requireNumber(source.score)
      const pageNumber = source.pageNumber === null ? null : requireNumber(source.pageNumber)
      const snippet = requireString(source.snippet)
      return { documentId, chunkId, title, sourceName, pageNumber, sectionTitle, chunkIndex, score, snippet,
        ...(typeof source.sourceUrl === 'string' && { sourceUrl: source.sourceUrl }) }
    }

    function requireString(value: unknown): string {
      if (typeof value !== 'string') throw new SyntaxError()
      return value
    }

    function requireNumber(value: unknown): number {
      if (typeof value !== 'number' || !Number.isFinite(value)) throw new SyntaxError()
      return value
    }
  } catch (cause) {
    signal.throwIfAborted()
    if (cause instanceof ChatApiError) throw cause
    throw new ChatApiError(cause instanceof SyntaxError
      ? '回答流格式异常，请重试。'
      : '接收回答时连接中断，请重试。', requestId)
  } finally {
    // 收到终止事件即可结束，不等待服务端关闭 HTTP 连接。
    void reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}
