import { readApiResponse } from '@/lib/apiResponse'

export interface StudyGoal {
  description: string
  startDate: string
  endDate: string
}

export interface StudyTask {
  stage: string
  title: string
  dueDate: string
  estimatedMinutes: number
  acceptance: string
}

export interface StudyDraft {
  goal: StudyGoal
  outline: { title: string; tasks: StudyTask[] }
}

type TaskStatus = 'PENDING' | 'POSTPONED' | 'COMPLETED' | 'SKIPPED'
export type TaskAction = Exclude<TaskStatus, 'PENDING'>

interface StudyEntry {
  id: string
  status: TaskAction
  previousDueDate: string
  dueDate: string
  previousEstimatedMinutes: number
  estimatedMinutes: number
  actualMinutes: number | null
  notes: string | null
  feedback: string | null
  createdAt: string
}

export interface StudyItem {
  id: string
  task: StudyTask
  status: TaskStatus
  history: StudyEntry[]
}

export interface StudySummary {
  id: string
  title: string
  status: 'DRAFT' | 'CONFIRMED'
  version: number
  goal: StudyGoal
}

export interface StudyPlan {
  plan: StudySummary
  tasks: StudyItem[]
  progress: { total: number; completed: number; skipped: number; remaining: number; actualMinutes: number }
}

const root = `${(import.meta.env?.VITE_API_BASE_URL || '/api').replace(/\/$/, '')}/v1/study-plans`
const resource = (id: string) => `/${encodeURIComponent(id)}`

async function studyRequest<T>(path: string, init?: RequestInit) {
  return readApiResponse<T>(await fetch(`${root}${path}`, init))
}

function write<T>(path: string, method: 'POST' | 'PUT', body: object) {
  return studyRequest<T>(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

export function listStudyPlans(offset: number, limit: number) {
  return studyRequest<StudySummary[]>(`?offset=${offset}&limit=${limit}`)
}

export function getStudyPlan(id: string, signal: AbortSignal) {
  return studyRequest<StudyPlan>(resource(id), { signal })
}

export function generateStudyDraft(goal: StudyGoal) {
  return write<StudyDraft>('/generate', 'POST', goal)
}

export function saveStudyDraft(draft: StudyDraft, plan?: StudySummary) {
  return plan
    ? write<StudyPlan>(resource(plan.id), 'PUT', { version: plan.version, draft })
    : write<StudyPlan>('', 'POST', draft)
}

export function confirmStudyPlan(plan: StudySummary) {
  return write<StudyPlan>(`${resource(plan.id)}/confirm`, 'POST', { version: plan.version })
}

export function recordStudyTask(plan: StudySummary, itemId: string, change: {
  status: TaskAction
  dueDate?: string
  estimatedMinutes?: number
  actualMinutes?: number
  notes?: string
  feedback?: string
}) {
  return write<StudyPlan>(`${resource(plan.id)}/items${resource(itemId)}/records`, 'POST', {
    ...change, version: plan.version,
  })
}
