export interface ApiResponse<T> {
  code: number
  data: T
  message: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function responseMessage(payload: unknown, fallback: string): string {
  if (!isRecord(payload)) return fallback
  if (typeof payload.detail === 'string' && payload.detail.trim()) return payload.detail
  if (typeof payload.message === 'string' && payload.message.trim()) return payload.message
  return fallback
}

export async function readApiResponse<T>(response: Response): Promise<T> {
  const payload: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(responseMessage(payload, `请求失败（HTTP ${response.status}）`))
  }
  if (!isRecord(payload) || typeof payload.code !== 'number' || !('data' in payload)) {
    throw new Error('服务响应格式无效')
  }
  if (payload.code !== 0) {
    throw new Error(responseMessage(payload, `请求失败（错误码 ${payload.code}）`))
  }
  return payload.data as T
}
