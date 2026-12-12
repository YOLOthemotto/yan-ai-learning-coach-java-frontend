import type { ApiProblem, ChatResponse } from '../types'

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '')

export class ChatApiError extends Error {
  readonly requestId?: string

  constructor(message: string, requestId?: string) {
    super(message)
    this.name = 'ChatApiError'
    this.requestId = requestId
  }
}

export async function sendChatMessage(message: string): Promise<ChatResponse> {
  let response: Response

  try {
    response = await fetch(`${apiBaseUrl}/v1/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message }),
    })
  } catch {
    throw new ChatApiError('无法连接学习教练服务，请确认 Java 后端已启动。')
  }

  const payload = await response.json().catch(() => null) as ChatResponse | ApiProblem | null
  if (!response.ok) {
    const problem = payload as ApiProblem | null
    throw new ChatApiError(
      problem?.detail || '这次提问没有发送成功，请稍后重试。',
      problem?.requestId,
    )
  }

  const result = payload as ChatResponse | null
  if (!result?.message?.content) {
    throw new ChatApiError('服务返回了无法识别的回答格式，请稍后重试。', result?.requestId)
  }

  return result
}
