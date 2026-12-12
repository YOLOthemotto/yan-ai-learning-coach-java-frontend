export type ChatRole = 'user' | 'assistant'

export interface ChatEntry {
  id: string
  role: ChatRole
  content: string
}

export interface ChatResponse {
  requestId: string
  message: {
    role: 'assistant'
    content: string
  }
}

export interface ApiProblem {
  detail?: string
  requestId?: string
}
