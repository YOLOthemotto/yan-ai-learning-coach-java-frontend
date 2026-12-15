import { useRef, useState } from 'react'
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowDown, BookOpenText, BracketsCurly, Brain, Check, ChatCircleText, DotsThree, PencilSimple, Plus, Sparkle, Trash, X } from '@phosphor-icons/react'
import { DropdownMenu } from 'radix-ui'
import { useChat } from '../useChat'
import type { CoachMode } from '../types'
import { Button } from '@/components/ui/button'
import { Transcript } from './Transcript'
import { PromptComposer } from './PromptComposer'
import { createConversation, deleteConversation, listConversations, renameConversation } from '@/features/conversations/api/conversationApi'
import type { Conversation, ConversationPage } from '@/features/conversations/api/conversationApi'

const suggestedQuestions = [
  { question: 'Spring AI 的 ChatClient 和 ChatModel 有什么区别？', Icon: BookOpenText },
  { question: 'RAG 是如何把检索内容交给大模型的？', Icon: Brain },
  { question: '用一个小例子解释 Python 的 generator。', Icon: BracketsCurly },
]

export function ChatWorkspace() {
  const [draft, setDraft] = useState('')
  const [mode, setMode] = useState<CoachMode>()
  const [showScrollButton, setShowScrollButton] = useState(false)
  const [conversationId, setConversationId] = useState<string | null>(null)
  const [isNewConversation, setIsNewConversation] = useState(false)
  const [conversationToDelete, setConversationToDelete] = useState<Conversation | null>(null)
  const scrollToBottomRef = useRef<(() => void) | null>(null)
  const [editingConversationId, setEditingConversationId] = useState<string | null>(null)
  const [titleDraft, setTitleDraft] = useState('')
  const composerRef = useRef<HTMLTextAreaElement>(null)
  const queryClient = useQueryClient()
  const {
    data: conversationPages,
    isLoading,
    isError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ['conversations'],
    queryFn: ({ pageParam }) => listConversations(pageParam),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage.hasMore ? lastPage.offset + lastPage.limit : undefined,
  })
  const conversations = conversationPages?.pages.flatMap((page) => page.items) ?? []
  const activeConversationId = isNewConversation ? null : conversationId ?? conversations[0]?.id ?? null
  const { turns, ask, busy, stop } = useChat(activeConversationId, mode)
  const createMutation = useMutation({
    mutationFn: createConversation,
    onSuccess: (conversation) => {
      setConversationId(conversation.id)
      setIsNewConversation(false)
      setShowScrollButton(false)
      scrollToBottomRef.current = null
      void queryClient.invalidateQueries({ queryKey: ['conversations'] })
    },
  })
  const renameMutation = useMutation({
    mutationFn: ({ id, title }: { id: string; title: string }) => renameConversation(id, title),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['conversations'] }),
  })
  const deleteMutation = useMutation({
    mutationFn: deleteConversation,
    onSuccess: async (_result, deletedId) => {
      await queryClient.invalidateQueries({ queryKey: ['conversations'] })
      const remaining = queryClient.getQueryData<{ pages: ConversationPage[] }>(['conversations'])
        ?.pages.flatMap((page) => page.items) ?? []
      setConversationId((current) => current === deletedId ? remaining[0]?.id ?? null : current)
      setShowScrollButton(false)
    },
  })

  function beginRename(id: string, title: string) {
    setEditingConversationId(id)
    setTitleDraft(title)
  }

  function saveRename(id: string) {
    const title = titleDraft.trim()
    if (title && title !== conversations.find((item) => item.id === id)?.title) {
      renameMutation.mutate({ id, title })
    }
    setEditingConversationId(null)
  }

  function cancelRename() {
    setEditingConversationId(null)
    setTitleDraft('')
  }

  async function submitQuestion() {
    if (!draft.trim() || busy || createMutation.isPending) return
    const question = draft.trim()
    setDraft('')
    let id = activeConversationId
    if (!id) {
      try {
        const conversation = await createMutation.mutateAsync()
        id = conversation.id
      } catch {
        setDraft(question)
        return
      }
    }
    void ask(question, false, id)
  }

  function startNewConversation() {
    if (busy || createMutation.isPending) return
    createMutation.reset()
    setConversationId(null)
    setIsNewConversation(true)
    setShowScrollButton(false)
    scrollToBottomRef.current = null
    setDraft('')
  }

  function chooseSuggestion(question: string) {
    setDraft(question)
    composerRef.current?.focus()
  }

  return (
    <div className="app-shell">
      <header className="masthead">
        <a className="brand" href="/" aria-label="Yan AI 学习教练首页">
          <span className="brand-mark" aria-hidden="true"><Sparkle weight="fill" /></span>
          <span className="brand-name">Yan <span>AI 学习教练</span></span>
        </a>
      </header>

      <div className="app-layout">
        <aside className="conversation-sidebar" aria-label="会话列表">
          <Button className={`new-conversation${isNewConversation ? ' is-selected' : ''}`} type="button" variant="ghost"
            aria-current={isNewConversation ? 'page' : undefined}
            disabled={createMutation.isPending || busy}
            onClick={startNewConversation}>
            <Plus aria-hidden="true" />新建会话
          </Button>
          {isLoading && <p className="conversation-hint" role="status">正在加载会话…</p>}
          {isError && <p className="conversation-hint" role="alert">会话列表加载失败，请刷新重试。</p>}
          {!isLoading && !isError && conversations.length === 0 && (
            <p className="conversation-hint">还没有会话，开始提问即可创建。</p>
          )}
          <nav className="conversation-list">
            {conversations.map((conversation) => (
              <div className={`conversation-row${conversation.id === activeConversationId ? ' selected' : ''}${editingConversationId === conversation.id ? ' editing' : ''}`} key={conversation.id}>
                {editingConversationId === conversation.id ? (
                  <>
                    <ChatCircleText className="conversation-icon" aria-hidden="true" />
                    <input
                      className="conversation-title-input"
                      aria-label="编辑会话标题"
                      maxLength={160}
                      value={titleDraft}
                      autoFocus
                      onChange={(event) => setTitleDraft(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') saveRename(conversation.id)
                        if (event.key === 'Escape') cancelRename()
                      }}
                    />
                    <button className="conversation-action" type="button" aria-label="保存标题"
                      disabled={!titleDraft.trim() || renameMutation.isPending}
                      onClick={() => saveRename(conversation.id)}><Check aria-hidden="true" /></button>
                    <button className="conversation-action" type="button" aria-label="取消重命名"
                      onClick={cancelRename}><X aria-hidden="true" /></button>
                  </>
                ) : (
                  <>
                    <button className="conversation-select" type="button" disabled={busy}
                      aria-current={conversation.id === activeConversationId ? 'page' : undefined}
                      onClick={() => {
                        setIsNewConversation(false)
                        setConversationId(conversation.id)
                        setShowScrollButton(false)
                        scrollToBottomRef.current = null
                      }}>
                      <ChatCircleText aria-hidden="true" />
                      <span>{conversation.title}</span>
                    </button>
                    <DropdownMenu.Root modal={false}>
                      <DropdownMenu.Trigger className="conversation-action conversation-menu-trigger"
                        aria-label={`更多会话操作：${conversation.title}`} disabled={busy}>
                        <DotsThree aria-hidden="true" weight="bold" />
                      </DropdownMenu.Trigger>
                      <DropdownMenu.Portal>
                        <DropdownMenu.Content
                          className="conversation-menu"
                          aria-label="会话操作"
                          align="end"
                          sideOffset={4}
                          collisionPadding={8}
                          onCloseAutoFocus={(event) => {
                            if (conversationToDelete || editingConversationId === conversation.id) event.preventDefault()
                          }}
                        >
                          <DropdownMenu.Item className="conversation-menu-item" disabled={busy}
                            onSelect={() => beginRename(conversation.id, conversation.title)}>
                            <PencilSimple aria-hidden="true" />重命名
                          </DropdownMenu.Item>
                          <DropdownMenu.Item className="conversation-menu-item conversation-menu-delete"
                            disabled={busy || deleteMutation.isPending}
                            onSelect={() => {
                              deleteMutation.reset()
                              setConversationToDelete(conversation)
                            }}>
                            <Trash aria-hidden="true" />删除
                          </DropdownMenu.Item>
                        </DropdownMenu.Content>
                      </DropdownMenu.Portal>
                    </DropdownMenu.Root>
                  </>
                )}
              </div>
            ))}
          </nav>
          {hasNextPage && (
            <button className="load-more-conversations" type="button" disabled={isFetchingNextPage}
              onClick={() => void fetchNextPage()}>
              {isFetchingNextPage ? '正在加载…' : '加载更多会话'}
            </button>
          )}
          {createMutation.isError && <p className="conversation-hint" role="alert">创建会话失败，请重试。</p>}
          {(renameMutation.isError || deleteMutation.isError) && <p className="conversation-hint" role="alert">操作失败，请稍后重试。</p>}
        </aside>

      <main className={`workspace${turns.length > 0 ? ' has-messages' : ''}`}>
        <section className="conversation-stage" aria-label="学习问答">
          {turns.length === 0 ? (
            <div className="welcome-sheet">
              <div className="welcome-emblem" aria-hidden="true"><Sparkle weight="fill" /></div>
              <h1>先懂原理，再看实例。</h1>
              <p className="welcome-copy">
                从 Java、Python 到 AI 应用开发，循序拆解每个问题。
              </p>
              <div className="suggestions">
                <p className="suggestions-title">可以这样开始</p>
                <div className="suggestions-list">
                  {suggestedQuestions.map(({ question, Icon }) => (
                    <Button
                      key={question}
                      className="suggestion-button"
                      type="button"
                      variant="ghost"
                      onClick={() => chooseSuggestion(question)}
                    >
                      <Icon className="suggestion-icon" aria-hidden="true" />
                      <span>{question}</span>
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <Transcript
              turns={turns}
              onRetry={(question) => void ask(question, true)}
              onScrollStateChange={setShowScrollButton}
              scrollToBottomRef={scrollToBottomRef}
            />
          )}
        </section>

        {turns.length === 0 && (
          <p className="privacy-note">提问和回答会保存在当前会话中，可随时切换回来。</p>
        )}

        <div className="composer-dock">
          <PromptComposer
            value={draft}
            mode={mode}
            onModeChange={setMode}
            creating={createMutation.isPending}
            busy={busy}
            onChange={setDraft}
            onSubmit={submitQuestion}
            onStop={stop}
            textareaRef={composerRef}
          />
          {showScrollButton && (
            <Button className="scroll-to-bottom" type="button" variant="secondary"
              aria-label="回到最新消息" onClick={() => scrollToBottomRef.current?.()}>
              <ArrowDown aria-hidden="true" />
              回到最新消息
            </Button>
          )}
        </div>
        <p className="page-footnote">模型回答请结合课程资料与实际代码验证。</p>
      </main>
      </div>
      {conversationToDelete && (
        <div className="delete-dialog-backdrop" onClick={() => setConversationToDelete(null)}>
          <section
            className="delete-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-dialog-title"
            aria-describedby="delete-dialog-description"
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event) => {
              if (event.key === 'Escape' && !deleteMutation.isPending) setConversationToDelete(null)
            }}
          >
            <h2 id="delete-dialog-title">删除此会话？</h2>
            <p id="delete-dialog-description">
              “{conversationToDelete.title}”及其 Spring AI 对话上下文将被删除，无法恢复。已保存的消息记录会保留在数据库中。
            </p>
            {deleteMutation.isError && <p className="delete-dialog-error" role="alert">删除失败，请稍后重试。</p>}
            <div className="delete-dialog-actions">
              <Button autoFocus type="button" variant="ghost" disabled={deleteMutation.isPending}
                onClick={() => setConversationToDelete(null)}>取消</Button>
              <Button type="button" variant="destructive" disabled={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate(conversationToDelete.id, {
                  onSuccess: () => setConversationToDelete(null),
                })}>
                {deleteMutation.isPending ? '正在删除…' : '删除且无法恢复'}
              </Button>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
