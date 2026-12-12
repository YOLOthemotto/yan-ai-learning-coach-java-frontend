import type { FormEvent, KeyboardEvent, RefObject } from 'react'

interface PromptComposerProps {
  value: string
  busy: boolean
  onChange: (value: string) => void
  onSubmit: () => void
  onStop: () => void
  textareaRef: RefObject<HTMLTextAreaElement | null>
}

export function PromptComposer({ value, busy, onChange, onSubmit, onStop, textareaRef }: PromptComposerProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!busy) onSubmit()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    // 中文输入法用 Enter 确认候选字；组合输入期间不能误触发发送。
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && event.nativeEvent.keyCode !== 229) {
      event.preventDefault()
      onSubmit()
    }
  }

  return (
    <form className="composer" onSubmit={handleSubmit}>
      <label className="sr-only" htmlFor="chat-prompt">输入你的学习问题</label>
      <textarea
        ref={textareaRef}
        id="chat-prompt"
        name="message"
        rows={2}
        maxLength={4000}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={busy ? '正在回答当前问题……' : '问一个问题，开始拆解……'}
        disabled={busy}
        aria-describedby="composer-hint"
      />
      <div className="composer-tools">
        <span id="composer-hint">Enter 发送 · Shift + Enter 换行</span>
        {busy ? (
          <button key="stop" className="send-button" type="button" onClick={onStop}>
            停止生成
            <svg aria-hidden="true" viewBox="0 0 20 20">
              <rect x="5" y="5" width="10" height="10" fill="currentColor" />
            </svg>
          </button>
        ) : (
          <button key="send" className="send-button" type="submit" disabled={!value.trim()}>
            发送问题
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
              <path d="M3.5 10h12m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        )}
      </div>
    </form>
  )
}
