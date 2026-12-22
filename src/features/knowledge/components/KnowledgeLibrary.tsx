import { useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowClockwise, BookOpen, Check, FileText, Plus, SpinnerGap, Trash, UploadSimple, X } from '@phosphor-icons/react'
import { Dialog } from 'radix-ui'
import { Button } from '@/components/ui/button'
import {
  createKnowledgeBase,
  deleteKnowledgeDocument,
  listKnowledgeBases,
  listKnowledgeDocuments,
  uploadKnowledgeDocument,
} from '../api/knowledgeApi'
import type { KnowledgeBase, KnowledgeDocumentStatus } from '../types'

interface KnowledgeLibraryProps {
  selectedKnowledgeBase: KnowledgeBase | null
  onSelect: (knowledgeBase: KnowledgeBase | null) => void
  onClose: () => void
}

export function KnowledgeLibrary({
  selectedKnowledgeBase,
  onSelect,
  onClose,
}: KnowledgeLibraryProps) {
  const [name, setName] = useState('')
  const [activeKnowledgeBaseId, setActiveKnowledgeBaseId] = useState<string | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const queryClient = useQueryClient()
  const basesQuery = useQuery({
    queryKey: ['knowledge-bases'],
    queryFn: listKnowledgeBases,
  })
  const bases = basesQuery.data ?? []
  const activeKnowledgeBaseIdNow = activeKnowledgeBaseId ?? selectedKnowledgeBase?.id ?? bases[0]?.id ?? null
  const activeKnowledgeBase = bases.find((item) => item.id === activeKnowledgeBaseIdNow)
  const documentsQuery = useQuery({
    queryFn: ({ queryKey, signal }) => listKnowledgeDocuments(queryKey[1], signal),
    queryKey: ['knowledge-documents', activeKnowledgeBase?.id ?? ''] as const,
    enabled: Boolean(activeKnowledgeBase),
    refetchInterval: (query) => !query.state.error &&
      query.state.data?.some((document) => document.status === 'processing') ? 2000 : false,
  })
  const createMutation = useMutation({
    mutationFn: createKnowledgeBase,
    onSuccess: async (created) => {
      setName('')
      setActiveKnowledgeBaseId(created.id)
      await queryClient.invalidateQueries({ queryKey: ['knowledge-bases'] })
    },
  })
  const uploadMutation = useMutation({
    mutationFn: ({ knowledgeBaseId, file }: { knowledgeBaseId: string; file: File }) =>
      uploadKnowledgeDocument(knowledgeBaseId, file),
    onSettled: async (_document, _error, variables) => {
      await queryClient.invalidateQueries({ queryKey: ['knowledge-documents', variables.knowledgeBaseId] })
    },
  })
  const deleteMutation = useMutation({
    mutationFn: ({ knowledgeBaseId, documentId }: { knowledgeBaseId: string; documentId: string }) =>
      deleteKnowledgeDocument(knowledgeBaseId, documentId),
    onSettled: async (_result, _error, variables) => {
      await queryClient.invalidateQueries({ queryKey: ['knowledge-documents', variables.knowledgeBaseId] })
    },
  })

  function createBase(event: FormEvent) {
    event.preventDefault()
    const trimmed = name.trim()
    if (trimmed) createMutation.mutate(trimmed)
  }

  function uploadFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file || !activeKnowledgeBaseIdNow) return
    uploadMutation.mutate({ knowledgeBaseId: activeKnowledgeBaseIdNow, file })
    event.target.value = ''
  }

  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) onClose() }}>
      <Dialog.Portal>
        <Dialog.Overlay className="knowledge-backdrop" />
        <Dialog.Content className="knowledge-library">
        <header className="knowledge-header">
          <div className="knowledge-heading">
            <BookOpen aria-hidden="true" />
            <div>
              <Dialog.Title>学习资料库</Dialog.Title>
              <Dialog.Description>整理学习资料，按知识库为问答提供参考。</Dialog.Description>
            </div>
          </div>
          <Dialog.Close className="knowledge-close" aria-label="关闭资料库">
            <X aria-hidden="true" />
          </Dialog.Close>
        </header>

        <section className="knowledge-create" aria-labelledby="knowledge-create-title">
          <h3 id="knowledge-create-title">新建知识库</h3>
          <form onSubmit={createBase}>
            <label className="sr-only" htmlFor="knowledge-base-name">知识库名称</label>
            <input
              id="knowledge-base-name"
              maxLength={120}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="例如：Spring AI 官方资料"
            />
            <Button type="submit" disabled={!name.trim() || createMutation.isPending}>
              <Plus aria-hidden="true" />{createMutation.isPending ? '创建中…' : '创建知识库'}
            </Button>
          </form>
          {createMutation.isError && (
            <p className="knowledge-error" role="alert">创建失败：{errorMessage(createMutation.error)}</p>
          )}
        </section>

        <div className="knowledge-shelves">
          <nav aria-label="知识库列表">
            {basesQuery.isLoading && <p className="knowledge-empty" role="status">正在读取资料库…</p>}
            {basesQuery.isError && (
              <div>
                <p className="knowledge-error" role="alert">无法加载知识库：{errorMessage(basesQuery.error)}</p>
                <Button variant="ghost" onClick={() => void basesQuery.refetch()}>重试</Button>
              </div>
            )}
            {!basesQuery.isLoading && !basesQuery.isError && bases.length === 0 && (
              <p className="knowledge-empty">先创建一个知识库，再上传学习资料。</p>
            )}
            {bases.map((base) => (
              <button
                className={`knowledge-base${base.id === activeKnowledgeBaseIdNow ? ' is-active' : ''}`}
                type="button"
                key={base.id}
                aria-current={base.id === activeKnowledgeBaseIdNow ? 'true' : undefined}
                onClick={() => setActiveKnowledgeBaseId(base.id)}
              >
                <BookOpen aria-hidden="true" />
                <span>{base.name}</span>
                {base.id === selectedKnowledgeBase?.id && <Check className="knowledge-base-check" aria-label="当前问答使用" />}
              </button>
            ))}
          </nav>

          {activeKnowledgeBase && (
            <section className="knowledge-content" aria-labelledby="knowledge-content-title">
              <div className="knowledge-content-heading">
                <div>
                  <h3 id="knowledge-content-title">{activeKnowledgeBase.name}</h3>
                  <p>选择用于问答后，只会检索此库中已处理的文档。</p>
                </div>
                <Button
                  className={selectedKnowledgeBase?.id === activeKnowledgeBase.id ? 'is-active' : ''}
                  type="button"
                  aria-pressed={selectedKnowledgeBase?.id === activeKnowledgeBase.id}
                  variant={selectedKnowledgeBase?.id === activeKnowledgeBase.id ? 'secondary' : 'default'}
                  onClick={() => onSelect(
                    selectedKnowledgeBase?.id === activeKnowledgeBase.id ? null : activeKnowledgeBase,
                  )}
                >
                  {selectedKnowledgeBase?.id === activeKnowledgeBase.id ? (
                    <><Check aria-hidden="true" />已用于问答</>
                  ) : '用于当前问答'}
                </Button>
              </div>

              <input
                hidden
                ref={fileInput}
                id="knowledge-upload"
                type="file"
                accept=".pdf,.md,.markdown,.txt,application/pdf,text/plain,text/markdown"
                onChange={uploadFile}
              />
              <button
                className="knowledge-upload"
                type="button"
                disabled={uploadMutation.isPending}
                onClick={() => fileInput.current?.click()}
              >
                {uploadMutation.isPending
                  ? <SpinnerGap className="knowledge-spinner" aria-hidden="true" />
                  : <UploadSimple aria-hidden="true" />}
                <span>{uploadMutation.isPending ? '正在解析并生成向量…' : '上传 PDF、Markdown 或 TXT'}</span>
                <small>最多 10 MB</small>
              </button>
              {uploadMutation.isError && uploadMutation.variables.knowledgeBaseId === activeKnowledgeBase.id && (
                <p className="knowledge-error" role="alert">上传失败：{errorMessage(uploadMutation.error)}</p>
              )}

              <div className="knowledge-document-heading">
                <h4>库内文档{documentsQuery.data ? `（${documentsQuery.data.length}）` : ''}</h4>
                <button type="button" className="knowledge-close" aria-label="刷新文档列表"
                  disabled={documentsQuery.isFetching} onClick={() => void documentsQuery.refetch()}>
                  <ArrowClockwise aria-hidden="true" />
                </button>
              </div>
              <div className="knowledge-documents" aria-live="polite">
                {documentsQuery.isLoading && <p className="knowledge-empty">正在读取文档…</p>}
                {documentsQuery.isError && <p className="knowledge-error" role="alert">
                  无法刷新文档：{errorMessage(documentsQuery.error)}
                </p>}
                {!documentsQuery.isError && documentsQuery.data?.length === 0 && (
                  <p className="knowledge-empty">这个知识库还没有文档。</p>
                )}
                {documentsQuery.data?.map((document) => (
                  <article className="knowledge-document" key={document.id}>
                    <FileText aria-hidden="true" />
                    <div className="knowledge-document-copy">
                      <strong>{document.title}</strong>
                      <span>{document.sourceName} · {formatFileSize(document.fileSize)}</span>
                      <span className={`knowledge-status status-${document.status}`}>
                        {statusLabel(document.status)}
                        {document.status === 'completed' && ` · ${document.chunkCount} 个切片`}
                      </span>
                      {document.failureReason && <p>{document.failureReason}</p>}
                    </div>
                    <button
                      className="knowledge-document-delete"
                      type="button"
                      aria-label={`删除 ${document.sourceName}`}
                      disabled={deleteMutation.isPending}
                      onClick={() => {
                        if (window.confirm(`删除“${document.sourceName}”及其全部检索向量？`)) {
                          deleteMutation.mutate({
                            knowledgeBaseId: activeKnowledgeBase.id,
                            documentId: document.id,
                          })
                        }
                      }}
                    >
                      <Trash aria-hidden="true" />
                    </button>
                  </article>
                ))}
              </div>
              {deleteMutation.isError && deleteMutation.variables.knowledgeBaseId === activeKnowledgeBase.id && (
                <p className="knowledge-error" role="alert">删除失败：{errorMessage(deleteMutation.error)}</p>
              )}
            </section>
          )}
        </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function statusLabel(status: KnowledgeDocumentStatus) {
  return status === 'processing' ? '正在处理' : status === 'completed' ? '可检索' : '处理失败'
}

function formatFileSize(size: number) {
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / 1024 / 1024).toFixed(1)} MB`
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : '请稍后重试'
}
