import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarDots, CaretDown, Check, Plus, Sparkle, X } from '@phosphor-icons/react'
import { Dialog, Select } from 'radix-ui'
import { Button } from '@/components/ui/button'
import { confirmStudyPlan, generateStudyDraft, getStudyPlan, listStudyPlans, recordStudyTask, saveStudyDraft } from './studyApi'
import type { StudyDraft, StudyItem, StudyPlan, StudySummary, StudyTask, TaskAction } from './studyApi'
import { StudyDate } from './StudyDate'
import { dateLabel, inPeriod, maxStudyDays, shiftDay, validPeriod } from './studyDates'
import './studyPlanner.css'

const pageSize = 30
const statusLabels = { PENDING: '待学习', POSTPONED: '已延期', COMPLETED: '已完成', SKIPPED: '已跳过' }
const taskActions = [
  { value: 'COMPLETED', label: '完成' },
  { value: 'POSTPONED', label: '延期' },
  { value: 'SKIPPED', label: '跳过' },
] as const
const blankTask = (dueDate = ''): StudyTask => ({ stage: '', title: '', dueDate, estimatedMinutes: 30, acceptance: '' })
const emptyDraft: StudyDraft = {
  goal: { description: '', startDate: '', endDate: '' },
  outline: { title: '', tasks: [blankTask()] },
}
type EditableTask = StudyTask & { editKey: number }

export default function StudyPlanner({ onClose }: { onClose: () => void }) {
  const [selectedId, setSelectedId] = useState<string>()
  const client = useQueryClient()
  const list = useInfiniteQuery({
    queryKey: ['study-plans'],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => listStudyPlans(pageParam, pageSize),
    getNextPageParam: (last, _pages, offset) => last.length === pageSize ? offset + pageSize : undefined,
  })
  const detail = useQuery({
    queryKey: ['study-plan', selectedId ?? ''] as const,
    queryFn: ({ queryKey, signal }) => getStudyPlan(queryKey[1], signal),
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    enabled: selectedId !== undefined,
  })

  async function saved(value: StudyPlan) {
    const key = ['study-plan', value.plan.id]
    await client.cancelQueries({ queryKey: key })
    client.setQueryData(key, value)
    setSelectedId((current) => current === selectedId ? value.plan.id : current)
    await client.invalidateQueries({ queryKey: ['study-plans'] })
  }

  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) onClose() }}>
      <Dialog.Portal>
        <Dialog.Overlay className="knowledge-backdrop" />
        <Dialog.Content className="knowledge-library study-planner">
          <header className="knowledge-header">
            <div className="knowledge-heading">
              <CalendarDots aria-hidden="true" />
              <div>
                <Dialog.Title>学习计划</Dialog.Title>
                <Dialog.Description>把目标拆成任务，用学习记录追踪实际进展。</Dialog.Description>
              </div>
            </div>
            <Dialog.Close className="knowledge-close" aria-label="关闭学习计划"><X aria-hidden="true" /></Dialog.Close>
          </header>
          <div className="study-layout">
            <nav aria-label="学习计划列表">
              <Button variant="outline" disabled={selectedId === undefined} aria-current={selectedId === undefined ? 'page' : undefined}
                onClick={() => setSelectedId(undefined)}>
                <Plus aria-hidden="true" />{selectedId === undefined ? '正在新建' : '新建计划'}
              </Button>
              {list.isPending && <p role="status">正在读取计划…</p>}
              {list.isError && <p role="alert">{message(list.error)} <button type="button" onClick={() => void list.refetch()}>重试</button></p>}
              {list.data?.pages.flat().map((plan) => (
                <button key={plan.id} type="button" className="study-list-plan"
                  aria-current={selectedId === plan.id ? 'true' : undefined} onClick={() => setSelectedId(plan.id)}>
                  <strong>{plan.title}</strong>
                  <small>{plan.status === 'DRAFT' ? '草案' : '已确认'}</small>
                </button>
              ))}
              {list.hasNextPage && <Button variant="ghost" disabled={list.isFetching} onClick={() => void list.fetchNextPage()}>加载更多</Button>}
            </nav>
            <section className="study-content" aria-label="计划内容">
              {!selectedId ? <DraftEditor key="new" onSaved={saved} /> : detail.data ? (
                <>
                  {detail.isError && <p role="alert">{message(detail.error)}</p>}
                  {detail.data.plan.status === 'DRAFT'
                    ? <DraftEditor key={`${selectedId}:${detail.data.plan.version}`} existing={detail.data}
                        onSaved={saved} reload={() => void detail.refetch()} />
                    : <ConfirmedPlan key={selectedId} value={detail.data} onSaved={saved} reload={() => void detail.refetch()} />}
                </>
              ) : detail.isError
                ? <p role="alert">{message(detail.error)} <button type="button" onClick={() => void detail.refetch()}>重试</button></p>
                : <p role="status">正在读取任务…</p>}
            </section>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function fromSaved(existing?: StudyPlan): StudyDraft {
  return existing ? {
    goal: existing.plan.goal,
    outline: { title: existing.plan.title, tasks: existing.tasks.map((item) => item.task) },
  } : emptyDraft
}

function editable(tasks: StudyTask[], start = 0): EditableTask[] {
  return tasks.map((task, index) => ({ ...task, editKey: start + index }))
}

function DraftEditor({ existing, onSaved, reload }: {
  existing?: StudyPlan
  onSaved: (value: StudyPlan) => Promise<void>
  reload?: () => void
}) {
  const [goal, setGoal] = useState(() => fromSaved(existing).goal)
  const [title, setTitle] = useState(() => fromSaved(existing).outline.title)
  const [tasks, setTasks] = useState(() => editable(fromSaved(existing).outline.tasks))
  const [dirty, setDirty] = useState(false)
  const [goalError, setGoalError] = useState('')
  const generate = useMutation({
    mutationFn: generateStudyDraft,
    onSuccess: (draft) => {
      setTitle(draft.outline.title)
      setTasks(editable(draft.outline.tasks))
      setDirty(true)
    },
  })
  const save = useMutation({ mutationFn: (draft: StudyDraft) => saveStudyDraft(draft, existing?.plan), onSuccess: onSaved })
  const confirm = useMutation({ mutationFn: confirmStudyPlan, onSuccess: onSaved })
  const busy = generate.isPending || save.isPending || confirm.isPending

  function updateGoal(fields: Partial<StudyDraft['goal']>) {
    setGoal((current) => ({ ...current, ...fields }))
    setDirty(true)
    setGoalError('')
  }

  function updateTask<K extends keyof StudyTask>(editKey: number, field: K, value: StudyTask[K]) {
    setTasks((current) => current.map((task) => task.editKey === editKey ? { ...task, [field]: value } : task))
    setDirty(true)
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    if (!validPeriod(goal.startDate, goal.endDate)) {
      setGoalError('请选择有效的学习周期。')
      return
    }
    const missing = tasks.findIndex((task) => !inPeriod(task.dueDate, goal.startDate, goal.endDate))
    if (missing !== -1) {
      setGoalError(`请为任务 ${missing + 1} 选择学习周期内的日期。`)
      event.currentTarget.querySelectorAll<HTMLButtonElement>('.study-task-editor .study-date-trigger')[missing]?.focus()
      return
    }
    save.mutate({ goal, outline: { title, tasks: tasks.map(({ stage, title, dueDate, estimatedMinutes, acceptance }) =>
      ({ stage, title, dueDate, estimatedMinutes, acceptance })) } })
  }

  function generateDraft() {
    if (!goal.description.trim() || !validPeriod(goal.startDate, goal.endDate)) {
      setGoalError('请先填写学习目标和有效的起止日期。')
      return
    }
    if ((title.trim() || tasks.some((task) => task.title.trim() || task.stage.trim() || task.acceptance.trim())) &&
      !window.confirm('生成结果将替换编辑器里的计划标题和任务，不会修改已保存的草案。继续生成？')) return
    setGoalError('')
    generate.mutate(goal)
  }

  return (
    <form className="study-editor" onSubmit={submit}>
      <h3>{existing ? '编辑计划草案' : '新建学习计划'}</h3>
      <p>填写目标和日期，可让 AI 起草，也可以自己安排任务。</p>
      <fieldset disabled={busy}>
        <label>学习目标<textarea required maxLength={500} rows={3} value={goal.description}
          onChange={(event) => updateGoal({ description: event.target.value })} placeholder="例如：用 Spring AI 做出带引用的问答功能" /></label>
        <StudyDate start={goal.startDate} end={goal.endDate}
          onChange={(startDate, endDate) => updateGoal({ startDate, endDate })} />
        <div className="study-generate">
          <small>最多 {maxStudyDays} 天</small>
          <Button type="button" variant="outline" onClick={generateDraft}>
            <Sparkle aria-hidden="true" />{generate.isPending ? '正在生成…' : '用 AI 生成草案'}
          </Button>
        </div>
        {goalError && <p role="alert">{goalError}</p>}
        {generate.isError && <p role="alert">生成失败：{message(generate.error)}</p>}
        <label>计划标题<input required maxLength={120} placeholder="给计划起个名字" value={title} onChange={(event) => { setTitle(event.target.value); setDirty(true) }} /></label>
        {tasks.map((task, index) => (
          <fieldset className="study-task-editor" key={task.editKey}>
            <legend>任务 {index + 1}</legend>
            <div className="study-fields">
              <label>任务名称<input required maxLength={160} value={task.title} placeholder="例如：接入对话模型"
                onChange={(event) => updateTask(task.editKey, 'title', event.target.value)} /></label>
              <label>学习阶段<input required maxLength={80} value={task.stage} placeholder="例如：基础实践"
                onChange={(event) => updateTask(task.editKey, 'stage', event.target.value)} /></label>
            </div>
            <div className="study-fields">
              <StudyDate label="安排日期" min={goal.startDate} max={goal.endDate} value={task.dueDate}
                onChange={(value: string) => { setGoalError(''); updateTask(task.editKey, 'dueDate', value) }} />
              <label>预计时长（分钟）<input required type="number" min={1} max={720} value={task.estimatedMinutes || ''}
                onChange={(event) => updateTask(task.editKey, 'estimatedMinutes', Number(event.target.value))} /></label>
            </div>
            <label>验收方式<input required maxLength={500} value={task.acceptance} placeholder="怎样判断这项任务已经完成？"
              onChange={(event) => updateTask(task.editKey, 'acceptance', event.target.value)} /></label>
            {tasks.length > 1 && <Button type="button" variant="ghost" onClick={() => {
              setTasks((current) => current.filter((item) => item.editKey !== task.editKey))
              setDirty(true)
            }}>移除任务</Button>}
          </fieldset>
        ))}
        <div className="study-actions">
          <Button type="button" variant="ghost" className="study-add" disabled={tasks.length >= 120} onClick={() => {
            setTasks((current) => [...current, ...editable([blankTask(goal.startDate)], Math.max(...current.map((task) => task.editKey)) + 1)])
            setDirty(true)
          }}><Plus aria-hidden="true" />添加任务</Button>
          {(!existing || dirty) && <Button type="submit">{save.isPending ? '正在保存…' : '保存草案'}</Button>}
          {existing && !dirty && <Button type="button"
            onClick={() => confirm.mutate(existing.plan)}>{confirm.isPending ? '正在确认…' : '确认并启用计划'}</Button>}
        </div>
      </fieldset>
      {save.isError && <p role="alert">保存失败：{message(save.error)}</p>}
      {confirm.isError && <p role="alert">确认失败：{message(confirm.error)}</p>}
      {reload && (save.isError || confirm.isError) && <Button type="button" variant="ghost"
        onClick={() => { if (!dirty || window.confirm('重新读取可能会丢弃未保存的修改。继续？')) reload() }}>读取最新版本</Button>}
    </form>
  )
}

function ConfirmedPlan({ value, onSaved, reload }: {
  value: StudyPlan
  onSaved: (value: StudyPlan) => Promise<void>
  reload: () => void
}) {
  const { plan, progress, tasks } = value
  const tasksByStage = new Map<string, StudyItem[]>()
  for (const item of tasks) {
    const group = tasksByStage.get(item.task.stage)
    if (group) group.push(item)
    else tasksByStage.set(item.task.stage, [item])
  }
  const [editing, setEditing] = useState<string>()

  return (
    <div className="study-confirmed">
      <h3>{plan.title}</h3>
      <p>{plan.goal.description}</p>
      <p>{dateLabel(plan.goal.startDate)} 至 {dateLabel(plan.goal.endDate)}</p>
      <div className="study-progress">
        <label>学习进度：{progress.completed} / {progress.total} 已完成
          <progress max={progress.total} value={progress.completed} />
        </label>
        <span>{progress.remaining} 待学习 · {progress.skipped} 已跳过 · 已学 {progress.actualMinutes} 分钟</span>
      </div>
      {[...tasksByStage].map(([stage, items]) => (
        <section key={stage} className="study-stage">
          <h4>{stage}</h4>
          {items.map((item) => (
            <article key={item.id} className="study-item">
              <strong>{item.task.title}</strong>
              <p>{dateLabel(item.task.dueDate)} · 预计 {item.task.estimatedMinutes} 分钟 · {statusLabels[item.status]}</p>
              <p>验收：{item.task.acceptance}</p>
              {(item.status === 'PENDING' || item.status === 'POSTPONED') && (
                editing === item.id ? <TaskRecordForm key={item.id} plan={plan} item={item}
                  reload={() => { setEditing(undefined); reload() }}
                  onSaved={async (saved) => { await onSaved(saved); setEditing(undefined) }}
                  onCancel={() => setEditing(undefined)} />
                  : <Button type="button" variant="outline" disabled={editing !== undefined}
                    onClick={() => setEditing(item.id)}>记录学习</Button>
              )}
              {item.history.length > 0 && <details>
                <summary>查看记录（{item.history.length}）</summary>
                <ul>{item.history.map((entry) => <li key={entry.id}>
                  <strong>{statusLabels[entry.status]}</strong> <time dateTime={entry.createdAt}>{new Date(entry.createdAt).toLocaleString('zh-CN')}</time>
                  {entry.status === 'POSTPONED' && <p>从 {dateLabel(entry.previousDueDate)} 调整到 {dateLabel(entry.dueDate)}
                    {entry.previousEstimatedMinutes !== entry.estimatedMinutes &&
                      `，预计时长从 ${entry.previousEstimatedMinutes} 调整为 ${entry.estimatedMinutes} 分钟`}</p>}
                  {entry.actualMinutes !== null && <p>实际学习 {entry.actualMinutes} 分钟</p>}
                  {entry.notes && <p>笔记：{entry.notes}</p>}
                  {entry.feedback && <p>反馈：{entry.feedback}</p>}
                </li>)}</ul>
              </details>}
            </article>
          ))}
        </section>
      ))}
    </div>
  )
}

function TaskRecordForm({ plan, item, onSaved, onCancel, reload }: {
  plan: StudySummary
  item: StudyItem
  onSaved: (value: StudyPlan) => Promise<void>
  onCancel: () => void
  reload: () => void
}) {
  const actionLabelId = useId()
  const [action, setAction] = useState<TaskAction>('COMPLETED')
  const [date, setDate] = useState('')
  const [estimate, setEstimate] = useState('')
  const [actual, setActual] = useState('')
  const [notes, setNotes] = useState('')
  const [feedback, setFeedback] = useState('')
  const earliest = shiftDay(item.task.dueDate, 1)
  const canSave = action !== 'POSTPONED' || inPeriod(date, earliest, plan.goal.endDate)
  const save = useMutation({
    mutationFn: () => recordStudyTask(plan, item.id, {
      status: action,
      dueDate: action === 'POSTPONED' ? date : undefined,
      estimatedMinutes: action === 'POSTPONED' && estimate ? Number(estimate) : undefined,
      actualMinutes: actual ? Number(actual) : undefined,
      notes: notes.trim() || undefined,
      feedback: feedback.trim() || undefined,
    }),
    onSuccess: onSaved,
  })
  return <form onSubmit={(event) => { event.preventDefault(); if (canSave && !save.isPending) save.mutate() }}>
    <fieldset className="study-record-form" disabled={save.isPending}>
      <div className="study-action-field">
        <span id={actionLabelId}>操作</span>
        <Select.Root value={action} disabled={save.isPending} onValueChange={(value) => {
          const next = taskActions.find((option) => option.value === value)
          if (next) setAction(next.value)
        }}>
          <Select.Trigger className="study-action-select" aria-labelledby={actionLabelId}>
            <Select.Value />
            <Select.Icon asChild><CaretDown aria-hidden="true" size={14} /></Select.Icon>
          </Select.Trigger>
          <Select.Portal>
            <Select.Content className="study-action-menu" position="popper" sideOffset={4} collisionPadding={12}>
              <Select.Viewport>
                {taskActions.map(({ value, label }) => (
                  <Select.Item key={value} value={value} className="study-action-option"
                    disabled={value === 'POSTPONED' && earliest > plan.goal.endDate}>
                    <Select.ItemText>{label}</Select.ItemText>
                    <Select.ItemIndicator asChild><Check aria-hidden="true" size={14} /></Select.ItemIndicator>
                  </Select.Item>
                ))}
              </Select.Viewport>
            </Select.Content>
          </Select.Portal>
        </Select.Root>
      </div>
      {action === 'POSTPONED' && <div className="study-fields">
        <StudyDate label="新日期" min={earliest} max={plan.goal.endDate} value={date} onChange={setDate} />
        <label>新预计分钟数（可选）<input type="number" min={1} max={720} value={estimate}
          placeholder={String(item.task.estimatedMinutes)} onChange={(event) => setEstimate(event.target.value)} /></label>
      </div>}
      <label>实际学习分钟数{action !== 'COMPLETED' && '（可选）'}<input required={action === 'COMPLETED'} type="number"
        min={0} max={1440} value={actual} onChange={(event) => setActual(event.target.value)} /></label>
      <label>笔记（可选）<textarea maxLength={2000} rows={2} value={notes} onChange={(event) => setNotes(event.target.value)} /></label>
      <label>反馈（可选）<textarea maxLength={2000} rows={2} value={feedback} onChange={(event) => setFeedback(event.target.value)} /></label>
      <div className="study-actions">
        <Button variant="ghost" type="button" onClick={onCancel}>取消</Button>
        <Button type="submit" disabled={!canSave}>保存记录</Button>
      </div>
    </fieldset>
    {save.isError && <p role="alert">记录失败：{message(save.error)} <button type="button" onClick={reload}>读取最新版本</button></p>}
  </form>
}

function message(error: unknown) {
  return error instanceof Error ? error.message : '请求未完成，请稍后重试。'
}
