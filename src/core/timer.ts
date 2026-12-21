import type {
  SessionRecord,
  TimerMode,
  TimerState,
} from '@/types/tomato'
import { reactive } from 'vue'
import {
  captureActiveDoc,
  resolveDocTitle,
} from '@/services/activeDoc'
import {
  buildRecordLabel,
  durationText,
} from '@/services/recordText'
import { playFinishSound } from '@/services/sound'
import { sanitizeInline } from '@/utils/format'
import { clockNow } from './clock'
import {
  t,
  tf,
  toast,
} from './i18n'
import { addRecord } from './records'
import {
  normalizeMinutes,
  settings,
  updateSettings,
} from './settings'
import {
  saveDebounced,
  saveNow,
} from './storage'

export type FinishKind = 'auto' | 'manual'
type SessionHandler = (record: SessionRecord) => void

/** 计时引擎单例：模块级状态，与 Vue 组件生命周期解耦 */
export const timer = reactive<TimerState>({
  status: 'idle',
  mode: 'countdown',
  durationMin: 25,
  startedAt: null,
  sessionStartedAt: null,
  accumulatedMs: 0,
  task: '',
  docId: '',
  docTitle: '',
})

let sessionHandler: SessionHandler | null = null
let tickHandle: ReturnType<typeof setInterval> | null = null
let heartbeatHandle: ReturnType<typeof setInterval> | null = null
let runtimeActive = false

export function setSessionHandler(handler: SessionHandler | null) {
  sessionHandler = handler
}

function generateId(): string {
  return `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
}

export function plannedMs(): number {
  return Math.max(1, Math.round(timer.durationMin)) * 60000
}

/** 有效专注时长（不含暂停） */
export function elapsedAt(at: number): number {
  if (timer.status === 'running' && timer.startedAt != null) {
    return timer.accumulatedMs + Math.max(0, at - timer.startedAt)
  }
  return timer.accumulatedMs
}

export function remainingAt(at: number): number {
  if (timer.mode !== 'countdown') return 0
  return Math.max(0, plannedMs() - elapsedAt(at))
}

export function serializeTimer() {
  return {
    version: 1,
    status: timer.status,
    mode: timer.mode,
    durationMin: timer.durationMin,
    startedAt: timer.startedAt,
    sessionStartedAt: timer.sessionStartedAt,
    accumulatedMs: timer.accumulatedMs,
    task: timer.task,
    docId: timer.docId,
    docTitle: timer.docTitle,
  }
}

function persistTimerNow() {
  saveNow('timer', serializeTimer())
}

/** 空闲时让模式/时长跟随设置 */
export function syncIdleWithSettings() {
  if (timer.status !== 'idle') return
  timer.mode = settings.defaultMode
  timer.durationMin = settings.defaultMinutes
}

export function selectMode(mode: TimerMode) {
  if (timer.status !== 'idle') return
  timer.mode = mode
  if (settings.defaultMode !== mode) updateSettings({ defaultMode: mode })
}

export function selectDuration(min: number) {
  if (timer.status !== 'idle') return
  const minutes = normalizeMinutes(min, settings.defaultMinutes)
  timer.durationMin = minutes
  if (settings.defaultMinutes !== minutes) updateSettings({ defaultMinutes: minutes })
}

export function setTask(task: string) {
  if (timer.status !== 'idle') return
  timer.task = task
  saveDebounced('timer', serializeTimer())
}

export function startTimer(): boolean {
  if (timer.status !== 'idle') return false
  const at = Date.now()
  if (timer.mode === 'countdown') {
    timer.durationMin = normalizeMinutes(settings.defaultMinutes, timer.durationMin || 25)
  }
  timer.task = sanitizeInline(timer.task, 80)
  const doc = captureActiveDoc()
  timer.docId = doc.docId
  timer.docTitle = doc.docTitle
  timer.startedAt = at
  timer.sessionStartedAt = at
  timer.accumulatedMs = 0
  timer.status = 'running'
  clockNow.value = at
  persistTimerNow()
  ensureTicker()
  if (doc.docId) {
    const docId = doc.docId
    resolveDocTitle(docId).then((title) => {
      if (title && timer.status !== 'idle' && timer.docId === docId) {
        timer.docTitle = title
        persistTimerNow()
      }
    }).catch(() => {})
  }
  return true
}

export function pauseTimer() {
  if (timer.status !== 'running') return
  const at = Date.now()
  timer.accumulatedMs = elapsedAt(at)
  timer.startedAt = null
  timer.status = 'paused'
  clockNow.value = at
  stopTicker()
  persistTimerNow()
}

export function resumeTimer() {
  if (timer.status !== 'paused') return
  const at = Date.now()
  timer.startedAt = at
  timer.status = 'running'
  clockNow.value = at
  persistTimerNow()
  ensureTicker()
}

export function toggleTimer() {
  if (timer.status === 'idle') startTimer()
  else if (timer.status === 'running') pauseTimer()
  else resumeTimer()
}

export function finishTimer() {
  finishInternal('manual', Date.now())
}

function resetToIdle() {
  timer.status = 'idle'
  timer.startedAt = null
  timer.sessionStartedAt = null
  timer.accumulatedMs = 0
  timer.task = ''
  timer.docId = ''
  timer.docTitle = ''
  syncIdleWithSettings()
}

function finishInternal(kind: FinishKind, at: number) {
  if (timer.status === 'idle') return
  const mode = timer.mode
  const sessionStartedAt = timer.sessionStartedAt ?? at
  const planned = mode === 'countdown' ? plannedMs() : 0
  const totalElapsed = elapsedAt(at)
  const task = sanitizeInline(timer.task, 80)
  const docId = timer.docId
  const docTitle = timer.docTitle
  // 先同步复位再处理后续，避免 tick 与点击/命令并发时重复记录
  resetToIdle()
  stopTicker()
  persistTimerNow()
  if (kind === 'manual' && totalElapsed < 60000) {
    toast(t('toast.tooShort'), 'info', 2500)
    return
  }
  const completed = mode === 'countdown' ? (totalElapsed >= planned || kind === 'auto') : true
  const durationMs = mode === 'countdown'
    ? (completed ? planned : totalElapsed)
    : totalElapsed
  // 倒计时到点：按理论结束时刻记录（跨暂停时也准确）
  const finishedAt = mode === 'countdown' && completed
    ? at - Math.max(0, totalElapsed - planned)
    : at
  const record: SessionRecord = {
    id: generateId(),
    mode,
    startedAt: Math.min(sessionStartedAt, finishedAt),
    finishedAt,
    durationSec: Math.max(1, Math.round(durationMs / 1000)),
    plannedSec: mode === 'countdown' ? Math.round(planned / 1000) : 0,
    completed,
    task,
    docId,
    docTitle,
    label: '',
    recordBlockId: '',
    dailyWritten: false,
  }
  record.label = buildRecordLabel(record)
  addRecord(record)
  if (settings.sound) playFinishSound()
  const dur = durationText(record.durationSec)
  if (mode === 'countup') toast(tf('toast.countupDone', { dur }), 'info', 3500)
  else if (completed) toast(tf('toast.countdownDone', { dur }), 'info', 3500)
  else toast(tf('toast.countdownEarly', { dur }), 'info', 3500)
  try {
    sessionHandler?.(record)
  } catch (err) {
    console.warn('[siyuan-tomato] sessionHandler 异常', err)
  }
}

function onTick() {
  const at = Date.now()
  clockNow.value = at
  if (timer.status === 'running' && timer.mode === 'countdown' && elapsedAt(at) >= plannedMs()) {
    finishInternal('auto', at)
  }
}

function ensureTicker() {
  if (tickHandle != null) return
  tickHandle = setInterval(onTick, 250)
}

function stopTicker() {
  if (tickHandle != null) {
    clearInterval(tickHandle)
    tickHandle = null
  }
}

/** 启动运行时：30s 心跳（跨天时刷新统计）+ 必要的 tick */
export function initTimerRuntime() {
  if (runtimeActive) return
  runtimeActive = true
  clockNow.value = Date.now()
  if (heartbeatHandle == null) {
    heartbeatHandle = setInterval(() => {
      clockNow.value = Date.now()
    }, 30000)
  }
  if (timer.status === 'running') ensureTicker()
}

export function disposeTimerRuntime() {
  runtimeActive = false
  stopTicker()
  if (heartbeatHandle != null) {
    clearInterval(heartbeatHandle)
    heartbeatHandle = null
  }
}

/** 从持久化数据恢复计时器（在 hydrateSettings 之后调用） */
export function hydrateTimer(raw: unknown) {
  if (!raw || typeof raw !== 'object') return
  const r = raw as Record<string, unknown>
  const status = r.status === 'running' || r.status === 'paused' ? r.status : 'idle'
  if (status === 'idle') {
    if (typeof r.task === 'string') timer.task = sanitizeInline(r.task, 80)
    return
  }
  const mode: TimerMode = r.mode === 'countup' ? 'countup' : 'countdown'
  const durationMin = normalizeMinutes(r.durationMin, settings.defaultMinutes)
  const accumulatedMs = typeof r.accumulatedMs === 'number' && Number.isFinite(r.accumulatedMs)
    ? Math.max(0, r.accumulatedMs)
    : 0
  const rawStartedAt = typeof r.startedAt === 'number' && Number.isFinite(r.startedAt) ? r.startedAt : null
  const startedAt = status === 'running' && rawStartedAt != null
    ? Math.min(rawStartedAt, Date.now())
    : null
  const rawSessionStart = typeof r.sessionStartedAt === 'number' && Number.isFinite(r.sessionStartedAt)
    ? r.sessionStartedAt
    : null
  timer.mode = mode
  timer.durationMin = durationMin
  timer.accumulatedMs = accumulatedMs
  timer.startedAt = startedAt
  timer.sessionStartedAt = rawSessionStart ?? startedAt ?? Date.now()
  timer.task = typeof r.task === 'string' ? sanitizeInline(r.task, 80) : ''
  timer.docId = typeof r.docId === 'string' ? r.docId : ''
  timer.docTitle = typeof r.docTitle === 'string' ? r.docTitle : ''
  // 运行中但缺少可靠锚点（坏数据）时退化为暂停
  timer.status = status === 'running' && startedAt == null ? 'paused' : status
}

/** 启动恢复：过期的倒计时立即按理论结束时刻补记；其余继续运行或保持暂停 */
export function restoreTimer() {
  if (timer.status === 'idle') {
    syncIdleWithSettings()
    return
  }
  const at = Date.now()
  clockNow.value = at
  if (timer.status === 'running') {
    if (timer.mode === 'countdown' && elapsedAt(at) >= plannedMs()) {
      finishInternal('auto', at)
    } else {
      ensureTicker()
    }
  }
}
