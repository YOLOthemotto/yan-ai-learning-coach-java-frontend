import { useLayoutEffect } from 'react'
import type { FormEvent, KeyboardEvent, RefObject } from 'react'
import { ArrowUp, Stop } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'

interface PromptComposerProps {
  value: string
  busy: boolean
  onChange: (value: string) => void
  onSubmit: () => void
  onStop: () => void
  textareaRef: RefObject<HTMLTextAreaElement | null>
}

export function PromptComposer({ value, busy, onChange, onSubmit, onStop, textareaRef }: PromptComposerProps) {
  useLayoutEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) return

    // 保持单行紧凑起始高度，内容增加时再长高，达到上限后在输入框内滚动。
    textarea.style.height = '0px'
    const maxHeight = 120
    textarea.style.height = `${Math.min(textarea.scrollHeight, maxHeight)}px`
    textarea.style.overflowY = textarea.scrollHeight > maxHeight ? 'auto' : 'hidden'
  }, [textareaRef, value])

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
    <Card className={`composer-card${busy ? ' is-generating' : ''}`}>
      <form className="composer" onSubmit={handleSubmit}>
        <label className="sr-only" htmlFor="chat-prompt">输入你的学习问题</label>
        <CardContent className="composer-content">
          <Textarea
            ref={textareaRef}
            id="chat-prompt"
            name="message"
            rows={1}
            maxLength={4000}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={busy ? '正在回答当前问题……' : '问一个问题，开始拆解……'}
            disabled={busy}
            aria-describedby="composer-hint"
            className="composer-textarea"
          />
          <div className="composer-tools">
            <span id="composer-hint">Enter 发送 · Shift + Enter 换行</span>
            {busy ? (
              <Button className="send-button stop-button" key="stop" type="button" onClick={onStop}>
                <Stop aria-hidden="true" weight="fill" />
                停止
              </Button>
            ) : (
              <Button className="send-button" key="send" type="submit" disabled={!value.trim()} aria-label="发送问题">
                <ArrowUp aria-hidden="true" weight="bold" />
              </Button>
            )}
          </div>
        </CardContent>
      </form>
    </Card>
  )
}
