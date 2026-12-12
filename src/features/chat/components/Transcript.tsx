import { lazy, Suspense, useLayoutEffect, useRef } from 'react'
import { ArrowClockwise } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import type { ChatTurn } from '../types'

const MarkdownAnswer = lazy(() => import('./MarkdownAnswer'))

interface TranscriptProps {
  turns: ChatTurn[]
  onRetry: (question: string) => void
}

export function Transcript({ turns, onRetry }: TranscriptProps) {
  const viewport = useRef<HTMLDivElement>(null)
  const notes = useRef<HTMLDivElement>(null)
  const following = useRef(true)

  useLayoutEffect(() => {
    const container = viewport.current!
    // 只跟随停留在底部的读者，异步加载 Markdown 引起的高度变化也遵循这一规则。
    const observer = new ResizeObserver(() => {
      if (following.current) container.scrollTop = container.scrollHeight
    })
    observer.observe(notes.current!)
    observer.observe(container)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      className="transcript"
      ref={viewport}
      tabIndex={0}
      onScroll={({ currentTarget }) => {
        following.current = currentTarget.scrollHeight - currentTarget.scrollTop - currentTarget.clientHeight <= 4
      }}
    >
      <div ref={notes}>
        {turns.map(({ id, question, answer, status, error }, index) => (
          <div key={id}>
            <article className="transcript-entry user">
              <div className="entry-label">
                <span className="entry-mark" aria-hidden="true">问</span>你的问题
              </div>
              <p className="entry-content">{question}</p>
            </article>
            <article className="transcript-entry assistant">
              <div className="entry-label">
                <span className="entry-mark" aria-hidden="true">答</span>学习教练
              </div>
              <div className="entry-content">
                {answer && (
                  <div className="markdown">
                    <Suspense fallback={<div className="plain-answer">{answer}</div>}>
                      <MarkdownAnswer content={answer} />
                    </Suspense>
                  </div>
                )}
                {status === 'streaming' && (
                  <div className="thinking-state" role="status">
                    <span className="thinking-mark" aria-hidden="true"><i /><i /><i /></span>
                    {answer ? '正在生成回答' : '正在整理思路'}
                  </div>
                )}
                {(error || status === 'stopped') && (
                  <div className={error ? 'error-state' : 'stopped-state'}>
                    {error ? (
                      <div role="alert">
                        <strong>这次回答没有完成</strong>
                        <p>{error.message}</p>
                        {error.requestId && <p>请求编号：{error.requestId}</p>}
                      </div>
                    ) : <span role="status">已停止生成</span>}
                    {index === turns.length - 1 && (
                      <Button className="retry-button" type="button" variant="secondary" onClick={() => onRetry(question)}>
                        <ArrowClockwise aria-hidden="true" />
                        重试
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </article>
          </div>
        ))}
      </div>
    </div>
  )
}
