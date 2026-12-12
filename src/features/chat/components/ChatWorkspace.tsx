import { useRef, useState } from 'react'
import { useChat } from '../useChat'
import { Transcript } from './Transcript'
import { PromptComposer } from './PromptComposer'

const suggestedQuestions = [
  'Spring AI 的 ChatClient 和 ChatModel 有什么区别？',
  'RAG 是如何把检索内容交给大模型的？',
  '用一个小例子解释 Python 的 generator。',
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
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none">
              <path d="M6 7.5h20v17H6z" stroke="currentColor" strokeWidth="1.5" />
              <path d="M10 12h12M10 16h8M10 20h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" />
              <path d="M25.5 7.5v6l-2-1.5-2 1.5v-6" fill="currentColor" />
            </svg>
          </span>
          <span className="brand-name">Yan <span>AI 学习教练</span></span>
        </a>
        <div className="session-note">
          <span className="status-mark" aria-hidden="true" />
          <span>即时问答</span>
          <span className="note-divider" aria-hidden="true" />
          <span>刷新后清空</span>
        </div>
      </header>

      <main className={`workspace${turns.length > 0 ? ' has-messages' : ''}`}>
        <section className="conversation-stage" aria-label="学习问答">
          {turns.length === 0 ? (
            <div className="welcome-sheet">
              <div className="sheet-index" aria-hidden="true">
                <span className="index-rule" />
                <span>LEARNING<br />NOTES</span>
              </div>
              <h1>从一个问题开始，<br /><span>把知识讲明白。</span></h1>
              <p className="welcome-copy">
                Java、Python，或 AI 应用开发中的疑惑。先理清原理，再一步步走到例子。
              </p>
              <div className="suggestions">
                <p className="suggestions-title">可以这样开始</p>
                <ul>
                  {suggestedQuestions.map((question, index) => (
                    <li key={question}>
                      <button type="button" onClick={() => chooseSuggestion(question)}>
                        <span className="suggestion-index">0{index + 1}</span>
                        <span>{question}</span>
                        <span className="suggestion-arrow" aria-hidden="true">↗</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <Transcript turns={turns} onRetry={(question) => void ask(question, true)} />
          )}
        </section>

        {turns.length === 0 && (
          <p className="privacy-note">对话只在本页暂存；每次提问独立发送，刷新后记录清空。</p>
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
          <span className="dock-caption">YAN / STUDY SESSION</span>
        </div>
        <p className="page-footnote">这是一个持续演进中的个人学习项目。模型回答请结合课程资料与实际代码验证。</p>
      </main>
    </div>
  )
}
