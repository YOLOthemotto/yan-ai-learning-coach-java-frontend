export interface KnowledgeBase {
  id: string
  name: string
  description: string | null
  createdAt: string
  updatedAt: string
}

export type KnowledgeDocumentStatus = 'processing' | 'completed' | 'failed'

export interface KnowledgeDocument {
  id: string
  knowledgeBaseId: string
  title: string
  sourceName: string
  contentType: string
  fileSize: number
  status: KnowledgeDocumentStatus
  failureReason: string | null
  chunkCount: number
  createdAt: string
  updatedAt: string
  completedAt: string | null
}

export interface KnowledgeCitation {
  sourceUrl?: string
  documentId: string
  chunkId: string
  title: string
  sourceName: string
  pageNumber: number | null
  sectionTitle: string
  chunkIndex: number
  score: number
  snippet: string
}
