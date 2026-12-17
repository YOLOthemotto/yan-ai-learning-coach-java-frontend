import { lazy, Suspense, useCallback, useLayoutEffect, useRef } from 'react'
import type { RefObject } from 'react'
import { ArrowClockwise } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { createScrollFollow } from '../scrollFollow'
import type { ChatTurn } from '../types'

const MarkdownAnswer = lazy(() => import('./MarkdownAnswer'))

interface TranscriptProps {
  sendCount: number
  turns: ChatTurn[]
  onRetry: (question: string) => void
  onScrollStateChange: (show: boolean) => void
  scrollToBottomRef: RefObject<(() => void) | null>
}

export function Transcript({ sendCount, turns, onRetry, onScrollStateChange, scrollToBottomRef }: TranscriptProps) {
  const viewport = useRef<HTMLDivElement>(null)
  const notes = useRef<HTMLDivElement>(null)
  const follow = useRef(createScrollFollow())
  const scrollToBottom = useCallback(() => {
    const container = viewport.current
    if (!container) return
    follow.current.sync(container, true)
    onScrollStateChange(false)
  }, [onScrollStateChange])

  useLayoutEffect(scrollToBottom, [scrollToBottom, sendCount])

  useLayoutEffect(() => {
    follow.current.sync(viewport.current!)
  }, [turns])

  useLayoutEffect(() => {
    scrollToBottomRef.current = scrollToBottom
    return () => { scrollToBottomRef.current = null }
  }, [scrollToBottom, scrollToBottomRef])

  useLayoutEffect(() => {
    const container = viewport.current!
    // 只跟随停留在底部的读者，异步加载 Markdown 引起的高度变化也遵循这一规则。
    const observer = new ResizeObserver(() => {
      follow.current.sync(container)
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
        onScrollStateChange(!follow.current.onScroll(currentTarget))
      }}
    >
      <div ref={notes}>
        {turns.map(({ id, question, answer, status, sources, error }, index) => (
          <div key={id}>
            <article className="transcript-entry user">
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
                {status === 'streaming' && !answer && (
                  <div className="thinking-state" role="status">
                    <span className="thinking-mark" aria-hidden="true"><i /><i /><i /></span>
                    正在思考
                  </div>
                )}
                {sources.length > 0 && (
                  <section className="answer-sources" aria-label="本次回答的资料来源">
                    <h3>引用资料</h3>
                    <ol>
                      {sources.map((source, sourceIndex) => (
                        <li key={source.chunkId}>
                          <span className="source-number">资料 {sourceIndex + 1}</span>
                          <div>
                            <strong>{source.title}</strong>
                            <p>
                              {source.sourceName}
                              {source.pageNumber !== null && ` · 第 ${source.pageNumber} 页`}
                              {` · 切片 ${source.chunkIndex + 1} · ${(source.score * 100).toFixed(0)}% 匹配`}
                            </p>
                            <details>
                              <summary>{source.sectionTitle}</summary>
                              <blockquote>{source.snippet}</blockquote>
                            </details>
                          </div>
                        </li>
                      ))}
                    </ol>
                  </section>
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
