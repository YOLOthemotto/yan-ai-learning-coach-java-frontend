import type { CoachMode } from '../../chat/types'
import type { KnowledgeCitation } from '@/features/knowledge/types'
import { readApiResponse } from '@/lib/apiResponse'

const apiBaseUrl = (import.meta.env?.VITE_API_BASE_URL || '/api').replace(/\/$/, '')

export interface Conversation {
  id: string
  title: string
  mode: CoachMode | null
  titlePending: boolean
  status: string
  createdAt: string
  updatedAt: string
}

export interface ConversationMessage {
  id: string
  conversationId: string
  sequence: number
  role: 'user' | 'assistant'
  content: string
  status: 'streaming' | 'completed' | 'failed' | 'stopped'
  sources?: KnowledgeCitation[]
  createdAt: string
}

export interface ConversationDetail {
  conversation: Conversation
  messages: ConversationMessage[]
}

export interface ConversationPage {
  items: Conversation[]
  offset: number
  limit: number
  hasMore: boolean
}

export async function listConversations(offset = 0): Promise<ConversationPage> {
  return readApiResponse(await fetch(`${apiBaseUrl}/v1/conversations?offset=${offset}&limit=30`))
}

export async function getConversation(id: string): Promise<ConversationDetail> {
  return readApiResponse(await fetch(`${apiBaseUrl}/v1/conversations/${encodeURIComponent(id)}`))
}

export async function createConversation(): Promise<Conversation> {
  return readApiResponse(await fetch(`${apiBaseUrl}/v1/conversations`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}),
  }))
}

export async function renameConversation(id: string, title: string): Promise<Conversation> {
  return readApiResponse(await fetch(`${apiBaseUrl}/v1/conversations/${encodeURIComponent(id)}`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title }),
  }))
}

export async function changeMode(id: string, mode?: CoachMode): Promise<Conversation> {
  return readApiResponse(await fetch(`${apiBaseUrl}/v1/conversations/${encodeURIComponent(id)}/mode`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: mode ?? null }),
  }))
}

export async function deleteConversation(id: string): Promise<void> {
  await readApiResponse<void>(await fetch(`${apiBaseUrl}/v1/conversations/${encodeURIComponent(id)}`, { method: 'DELETE' }))
}
