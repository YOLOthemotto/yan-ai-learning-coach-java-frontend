import { useRef, useState } from 'react'
import { BookOpenText, BracketsCurly, Brain, Sparkle } from '@phosphor-icons/react'
import { useChat } from '../useChat'
import { Button } from '@/components/ui/button'
import { Transcript } from './Transcript'
import { PromptComposer } from './PromptComposer'

const suggestedQuestions = [
  { question: 'Spring AI 的 ChatClient 和 ChatModel 有什么区别？', Icon: BookOpenText },
  { question: 'RAG 是如何把检索内容交给大模型的？', Icon: Brain },
  { question: '用一个小例子解释 Python 的 generator。', Icon: BracketsCurly },
]

export function ChatWorkspace() {
  const [draft, setDraft] = useState('')
  const { turns, ask, busy, stop } = useChat()
  const composerRef = useRef<HTMLTextAreaElement>(null)

  function submitQuestion() {
    if (!draft.trim() || busy) return
    void ask(draft.trim())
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
        <div className="session-note">
          <span className="status-mark" aria-hidden="true" />
          <span>即时问答</span>
          <span className="session-separator" aria-hidden="true">·</span>
          <span>刷新后清空</span>
        </div>
      </header>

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
            <Transcript turns={turns} onRetry={(question) => void ask(question, true)} />
          )}
        </section>

        {turns.length === 0 && (
          <p className="privacy-note">对话仅在当前页面暂存，不会保存为历史记录。</p>
        )}

        <div className="composer-dock">
          <PromptComposer
            value={draft}
            busy={busy}
            onChange={setDraft}
            onSubmit={submitQuestion}
            onStop={stop}
            textareaRef={composerRef}
          />
        </div>
        <p className="page-footnote">模型回答请结合课程资料与实际代码验证。</p>
      </main>
    </div>
  )
}
