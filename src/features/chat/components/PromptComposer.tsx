import { useLayoutEffect } from 'react'
import type { FormEvent, KeyboardEvent, RefObject } from 'react'
import { ArrowUp, BookOpen, BookOpenText, CaretDown, Check, ListChecks, SlidersHorizontal, Stop, Student, X } from '@phosphor-icons/react'
import { Select } from 'radix-ui'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import type { CoachMode } from '../types'
import type { KnowledgeBase } from '@/features/knowledge/types'

const defaultMode = {
  value: 'default',
  label: '跟随默认',
  description: '使用服务端当前设置',
  hint: '问一个问题，开始拆解……',
  Icon: SlidersHorizontal,
} as const

const modes = [
  { value: 'EXPLAIN', label: '概念讲解', description: '先讲结论，再举例', hint: '想弄懂哪个概念？', Icon: BookOpenText },
  { value: 'TUTOR', label: '循序辅导', description: '给一个提示，带你往下做', hint: '说说你试过的方法，卡在哪一步？', Icon: ListChecks },
  { value: 'INTERVIEW', label: '模拟面试', description: '先考一道题，再根据回答追问', hint: '想练习哪个岗位或技术主题？', Icon: Student },
] satisfies { value: CoachMode; label: string; description: string; hint: string; Icon: typeof BookOpenText }[]

interface PromptComposerProps {
  value: string
  busy: boolean
  creating: boolean
  mode: CoachMode | undefined
  knowledgeBase: KnowledgeBase | null
  onModeChange: (mode: CoachMode | undefined) => void
  onChange: (value: string) => void
  onSubmit: () => void
  onStop: () => void
  onClearKnowledgeBase: () => void
  textareaRef: RefObject<HTMLTextAreaElement | null>
}

export function PromptComposer({
  value, busy, creating, mode, knowledgeBase, onModeChange, onChange, onSubmit, onStop,
  onClearKnowledgeBase, textareaRef,
}: PromptComposerProps) {
  const selectedMode = modes.find((item) => item.value === mode) ?? defaultMode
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
            placeholder={busy ? '正在回答当前问题……'
              : knowledgeBase ? `基于“${knowledgeBase.name}”提问……` : selectedMode.hint}
            disabled={busy}
            aria-describedby="composer-hint"
            className="composer-textarea"
          />
          <div className="composer-tools">
            <div className="composer-tool-group">
              <Select.Root
                value={selectedMode.value}
                disabled={busy || creating}
                onValueChange={(value) => onModeChange(modes.find((item) => item.value === value)?.value)}
              >
                <Select.Trigger className="coach-mode" aria-label={`教练模式：${selectedMode.label}`} data-explicit={mode !== undefined}>
                  <selectedMode.Icon aria-hidden="true" size={16} />
                  <Select.Value />
                  <Select.Icon asChild><CaretDown aria-hidden="true" size={11} /></Select.Icon>
                </Select.Trigger>
                <Select.Portal>
                  <Select.Content className="coach-mode-menu" position="popper" side="top" align="start" sideOffset={8} collisionPadding={12}>
                    <Select.Viewport>
                      {[defaultMode, ...modes].map(({ value, label, description, Icon }) => (
                        <Select.Item key={value} value={value} className="coach-mode-option" textValue={label}>
                          <Icon className="coach-mode-option-icon" aria-hidden="true" size={18} />
                          <div className="coach-mode-option-copy">
                            <Select.ItemText>{label}</Select.ItemText>
                            <span className="coach-mode-option-description">{description}</span>
                          </div>
                          <Select.ItemIndicator asChild><Check aria-hidden="true" size={15} weight="bold" /></Select.ItemIndicator>
                        </Select.Item>
                      ))}
                    </Select.Viewport>
                  </Select.Content>
                </Select.Portal>
              </Select.Root>
              {knowledgeBase && (
                <span className="knowledge-context">
                  <BookOpen aria-hidden="true" />
                  <span>{knowledgeBase.name}</span>
                  <button type="button" aria-label="取消使用资料库" disabled={busy || creating}
                    onClick={onClearKnowledgeBase}>
                    <X aria-hidden="true" />
                  </button>
                </span>
              )}
            </div>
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
