import { useEffect, useRef, useState } from 'react'
import { ChatApiError, streamChatMessage } from './api/chatApi'
import type { ChatTurn } from './types'

export function useChat() {
  const [turns, setTurns] = useState<ChatTurn[]>([])
  const active = useRef<AbortController | null>(null)
  const latest = turns.at(-1)

  useEffect(() => () => {
    active.current?.abort()
    active.current = null
  }, [])

  async function ask(question: string, retry = false) {
    if (active.current || !question.trim()) return
    const controller = new AbortController()
    active.current = controller
    const id = crypto.randomUUID()
    const turn: ChatTurn = { id, question, answer: '', status: 'streaming' }
    setTurns((current) => [...(retry ? current.slice(0, -1) : current), turn])

    // 同一帧内合并增量，避免每个词都重新解析整篇 Markdown。
    let answer = ''
    let frame: number | undefined
    function update(status: ChatTurn['status'], error?: ChatApiError) {
      if (active.current !== controller) return
      const next = { ...turn, answer, status, error }
      setTurns((current) => current.at(-1)?.id === id ? [...current.slice(0, -1), next] : current)
    }

    try {
      await streamChatMessage(question, controller.signal, (content) => {
        answer += content
        frame ??= requestAnimationFrame(() => {
          frame = undefined
          update('streaming')
        })
      })
      update('completed')
    } catch (cause) {
      update('failed', cause instanceof ChatApiError ? cause : new ChatApiError('接收回答失败，请重试。'))
    } finally {
      if (frame !== undefined) cancelAnimationFrame(frame)
      if (active.current === controller) active.current = null
    }
  }

  function stop() {
    const controller = active.current
    if (!controller) return
    // 先撤销旧请求的写入权限，保留画面上已有的回答，再中断网络读取。
    active.current = null
    controller.abort()
    setTurns((current) => current.map((turn) => turn.status === 'streaming'
      ? { ...turn, status: 'stopped' }
      : turn))
  }

  return { turns, busy: latest?.status === 'streaming', ask, stop }
}
