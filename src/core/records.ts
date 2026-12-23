import type {
  DayBucket,
  FocusSummary,
  SessionRecord,
  TimerMode,
  WeekBar,
} from '@/types/tomato'
import {
  computed,
  ref,
} from 'vue'
import {
  addDays,
  dayKey,
  startOfDay,
  startOfWeek,
  weekdayIndex,
} from '@/utils/format'
import { clockNow } from './clock'
import { saveNow } from './storage'

/** 全量历史记录，按 finishedAt 升序 */
export const records = ref<SessionRecord[]>([])

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

export function normalizeRecord(raw: unknown): SessionRecord | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  if (typeof r.id !== 'string' || !r.id) return null
  if (!isFiniteNumber(r.startedAt) || !isFiniteNumber(r.finishedAt)) return null
  if (!isFiniteNumber(r.durationSec) || r.durationSec <= 0) return null
  const mode: TimerMode = r.mode === 'countup' ? 'countup' : 'countdown'
  const rec: SessionRecord = {
    id: r.id,
    mode,
    startedAt: r.startedAt,
    finishedAt: r.finishedAt,
    durationSec: Math.max(1, Math.round(r.durationSec)),
    plannedSec: isFiniteNumber(r.plannedSec) && r.plannedSec >= 0 ? Math.round(r.plannedSec) : 0,
    completed: r.completed !== false,
    task: typeof r.task === 'string' ? r.task : '',
    docId: typeof r.docId === 'string' ? r.docId : '',
    docTitle: typeof r.docTitle === 'string' ? r.docTitle : '',
    label: typeof r.label === 'string' ? r.label : '',
    recordBlockId: typeof r.recordBlockId === 'string' ? r.recordBlockId : '',
    dailyWritten: r.dailyWritten === true,
  }
  if (typeof r.dailyError === 'string' && r.dailyError) rec.dailyError = r.dailyError
  if (r.writtenTarget === 'daily' || r.writtenTarget === 'doc') rec.writtenTarget = r.writtenTarget
  return rec
}

/** 是否还需要写入：本体尚未写入 */
export function needsWrite(rec: SessionRecord): boolean {
  return !rec.dailyWritten
}

export function hydrateRecords(raw: unknown) {
  const list = raw && typeof raw === 'object' && Array.isArray((raw as { records?: unknown }).records)
    ? (raw as { records: unknown[] }).records
    : []
  const out: SessionRecord[] = []
  for (const item of list) {
    const rec = normalizeRecord(item)
    if (rec) out.push(rec)
  }
  out.sort((a, b) => a.finishedAt - b.finishedAt)
  records.value = out
}

export function serializeRecords() {
  return {
    version: 1,
    records: records.value,
  }
}

export function persistRecords() {
  saveNow('records', serializeRecords())
}

export function addRecord(rec: SessionRecord) {
  records.value = [...records.value, rec]
  persistRecords()
}

export function updateRecord(id: string, patch: Partial<SessionRecord>) {
  const index = records.value.findIndex((item) => item.id === id)
  if (index < 0) return
  const next: SessionRecord = {
    ...records.value[index],
    ...patch,
  }
  if ('dailyError' in patch && !patch.dailyError) delete next.dailyError
  const copy = records.value.slice()
  copy[index] = next
  records.value = copy
  persistRecords()
}

/** 从历史中删除一条记录（只删插件存储，不改动已写入日记的内容） */
export function removeRecord(id: string): boolean {
  const index = records.value.findIndex((item) => item.id === id)
  if (index < 0) return false
  const copy = records.value.slice()
  copy.splice(index, 1)
  records.value = copy
  persistRecords()
  return true
}

export function getRecord(id: string): SessionRecord | undefined {
  return records.value.find((item) => item.id === id)
}

/** 汇总：今日 / 本周（周一起） / 近 7 天每日 / 按日分组（新→旧） */
export function summarize(list: SessionRecord[], nowMs: number): FocusSummary {
  const todayStart = startOfDay(nowMs)
  const todayEnd = addDays(todayStart, 1)
  const weekStart = startOfWeek(nowMs)
  const weekEnd = addDays(weekStart, 7)
  let todaySec = 0
  let todayCount = 0
  let weekSec = 0
  let weekCount = 0
  const dayMap = new Map<string, DayBucket>()
  for (const rec of list) {
    const key = dayKey(rec.finishedAt)
    let bucket = dayMap.get(key)
    if (!bucket) {
      bucket = {
        key,
        records: [],
        totalSec: 0,
      }
      dayMap.set(key, bucket)
    }
    bucket.records.push(rec)
    bucket.totalSec += rec.durationSec
    if (rec.finishedAt >= todayStart && rec.finishedAt < todayEnd) {
      todaySec += rec.durationSec
      todayCount += 1
    }
    if (rec.finishedAt >= weekStart && rec.finishedAt < weekEnd) {
      weekSec += rec.durationSec
      weekCount += 1
    }
  }
  const last7: WeekBar[] = []
  for (let i = 6; i >= 0; i -= 1) {
    const ts = addDays(todayStart, -i)
    const key = dayKey(ts)
    last7.push({
      key,
      weekday: weekdayIndex(ts),
      sec: dayMap.get(key)?.totalSec ?? 0,
      isToday: i === 0,
    })
  }
  const byDay = [...dayMap.values()]
    .sort((a, b) => (a.key < b.key ? 1 : -1))
    .map((bucket) => ({
      key: bucket.key,
      totalSec: bucket.totalSec,
      records: bucket.records.slice().sort((a, b) => b.finishedAt - a.finishedAt),
    }))
  return {
    todaySec,
    todayCount,
    weekSec,
    weekCount,
    last7,
    byDay,
  }
}

export const focusSummary = computed<FocusSummary>(() => summarize(records.value, clockNow.value))
