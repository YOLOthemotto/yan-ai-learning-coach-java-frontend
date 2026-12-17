import { useEffect, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ChatApiError, streamChatMessage } from './api/chatApi'
import { getConversation } from '@/features/conversations/api/conversationApi'
import type { ChatTurn, CoachMode } from './types'

function toTurns(messages: Awaited<ReturnType<typeof getConversation>>['messages']): ChatTurn[] {
  const turns: ChatTurn[] = []
  for (let index = 0; index < messages.length; index += 1) {
    const message = messages[index]
    if (message.role !== 'user') continue
    const answer = messages[index + 1]?.role === 'assistant' ? messages[index + 1] : undefined
    turns.push({
      id: message.id,
      question: message.content,
      answer: answer?.content ?? '',
      sources: answer?.sources ?? [],
      status: answer?.status === 'streaming' ? 'streaming'
        : answer?.status === 'failed' ? 'failed'
          : answer?.status === 'stopped' ? 'stopped' : 'completed',
      ...(answer?.status === 'failed' ? { error: new ChatApiError('这条回答生成失败，请重新提问。') } : {}),
    })
  }
  return turns
}

export function useChat(conversationId: string | null, mode?: CoachMode, knowledgeBaseId?: string) {
  const [turns, setTurns] = useState<ChatTurn[]>([])
  const active = useRef<AbortController | null>(null)
  const activeConversation = useRef(conversationId)
  const queryClient = useQueryClient()
  const { data } = useQuery({
    queryKey: ['conversation', conversationId],
    queryFn: () => getConversation(conversationId!),
    enabled: Boolean(conversationId),
  })
  const history = data?.messages
  const latest = turns.at(-1)

  useEffect(() => {
    if (activeConversation.current !== conversationId) {
      active.current?.abort()
      active.current = null
      activeConversation.current = conversationId
      setTurns([])
    }
    if (!active.current) setTurns(history ? toTurns(history) : [])
  }, [conversationId, history])

  useEffect(() => () => {
    active.current?.abort()
    active.current = null
  }, [])

  async function ask(question: string, retry = false, targetConversationId = conversationId) {
    if (active.current || !question.trim() || !targetConversationId) return
    const controller = new AbortController()
    active.current = controller
    activeConversation.current = targetConversationId
    const id = crypto.randomUUID()
    const turn: ChatTurn = { id, question, answer: '', status: 'streaming', sources: [] }
    setTurns((current) => [...(retry ? current.slice(0, -1) : current), turn])

    let answer = ''
    let sources: ChatTurn['sources'] = []
    const previewTimer = !turns.length ? setTimeout(() => {
      void queryClient.invalidateQueries({ queryKey: ['conversations'] })
    }, 600) : undefined
    let frame: number | undefined
    function update(status: ChatTurn['status'], error?: ChatApiError) {
      if (active.current !== controller) return
      const next = { ...turn, answer, sources, status, error }
      setTurns((current) => current.at(-1)?.id === id ? [...current.slice(0, -1), next] : current)
    }

    try {
      await streamChatMessage(question, controller.signal, (content) => {
        answer += content
        frame ??= requestAnimationFrame(() => {
          frame = undefined
          update('streaming')
        })
      }, targetConversationId, mode, knowledgeBaseId, (retrieved) => {
        sources = retrieved
        update('streaming')
      })
      update('completed')
    } catch (cause) {
      update('failed', cause instanceof ChatApiError ? cause : new ChatApiError('接收回答失败，请重试。'))
    } finally {
      clearTimeout(previewTimer)
      if (frame !== undefined) cancelAnimationFrame(frame)
      if (active.current === controller) active.current = null
      void queryClient.invalidateQueries({ queryKey: ['conversation', targetConversationId] })
      void queryClient.invalidateQueries({ queryKey: ['conversations'] })
    }
  }

  function stop() {
    const controller = active.current
    if (!controller) return
    active.current = null
    controller.abort()
    setTurns((current) => current.map((turn) => turn.status === 'streaming'
      ? { ...turn, status: 'stopped' }
      : turn))
  }

  return { turns, busy: latest?.status === 'streaming', ask, stop }
}
