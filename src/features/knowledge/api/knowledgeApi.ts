import { readApiResponse } from '@/lib/apiResponse'
import type { KnowledgeBase, KnowledgeCitation, KnowledgeDocument } from '../types'

const apiBaseUrl = (import.meta.env?.VITE_API_BASE_URL || '/api').replace(/\/$/, '')

export async function listKnowledgeBases(): Promise<KnowledgeBase[]> {
  return readApiResponse(await fetch(`${apiBaseUrl}/v1/knowledge-bases`))
}

export async function createKnowledgeBase(name: string): Promise<KnowledgeBase> {
  return readApiResponse(await fetch(`${apiBaseUrl}/v1/knowledge-bases`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  }))
}

export async function listKnowledgeDocuments(knowledgeBaseId: string, signal?: AbortSignal): Promise<KnowledgeDocument[]> {
  return readApiResponse(await fetch(
    `${apiBaseUrl}/v1/knowledge-bases/${encodeURIComponent(knowledgeBaseId)}/documents`,
    { signal },
  ))
}

export async function uploadKnowledgeDocument(
  knowledgeBaseId: string,
  file: File,
): Promise<KnowledgeDocument> {
  const body = new FormData()
  body.append('file', file)
  return readApiResponse(await fetch(
    `${apiBaseUrl}/v1/knowledge-bases/${encodeURIComponent(knowledgeBaseId)}/documents`,
    { method: 'POST', body },
  ))
}

export async function deleteKnowledgeDocument(
  knowledgeBaseId: string,
  documentId: string,
): Promise<void> {
  await readApiResponse<void>(await fetch(
    `${apiBaseUrl}/v1/knowledge-bases/${encodeURIComponent(knowledgeBaseId)}/documents/${encodeURIComponent(documentId)}`,
    { method: 'DELETE' },
  ))
}

export async function searchKnowledge(
  knowledgeBaseId: string,
  query: string,
): Promise<KnowledgeCitation[]> {
  const response = await readApiResponse<{ citations: KnowledgeCitation[] }>(
    await fetch(`${apiBaseUrl}/v1/knowledge-bases/${encodeURIComponent(knowledgeBaseId)}/search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query }),
    }),
  )
  return response.citations
}
