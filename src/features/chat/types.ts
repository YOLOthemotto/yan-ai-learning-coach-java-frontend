import type { ChatApiError } from './api/chatApi'

export interface ChatTurn {
  id: string
  question: string
  answer: string
  status: 'streaming' | 'completed' | 'stopped' | 'failed'
  error?: ChatApiError
}
