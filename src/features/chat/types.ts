import type { ChatApiError } from './api/chatApi'
import type { KnowledgeCitation } from '@/features/knowledge/types'

export type CoachMode = 'EXPLAIN' | 'TUTOR' | 'INTERVIEW'

export interface ChatTurn {
  id: string
  question: string
  answer: string
  status: 'streaming' | 'completed' | 'stopped' | 'failed'
  sources: KnowledgeCitation[]
  error?: ChatApiError
}
