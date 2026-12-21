import type { SessionRecord } from '@/types/tomato'
import {
  addDays,
  dayKey,
  parseDayKey,
  startOfDay,
  startOfWeek,
} from '@/utils/format'

export type PeriodType = 'day' | 'week' | 'month' | 'custom'

export interface PeriodRange {
  /** 起点（本地零点，含） */
  start: number
  /** 终点（本地零点，不含） */
  end: number
}

export interface LifetimeStats {
  count: number
  totalSec: number
  /** 有专注记录的天数 */
  activeDays: number
  /** 按有记录的天数折算的日均秒数 */
  avgPerActiveDaySec: number
  firstAt: number | null
}

export interface DayPoint {
  key: string
  ts: number
  sec: number
}

/** 一天按 2 小时切成 12 个时段 */
export const HOUR_BUCKET_COUNT = 12
export const HOURS_PER_BUCKET = 2
/** 自定义周期最多包含的天数 */
export const MAX_CUSTOM_DAYS = 31

/** 全量累计：次数、总时长、有记录的天数与日均时长 */
export function lifetimeStats(list: SessionRecord[]): LifetimeStats {
  let totalSec = 0
  let firstAt: number | null = null
  const days = new Set<string>()
  for (const rec of list) {
    totalSec += rec.durationSec
    days.add(dayKey(rec.finishedAt))
    if (firstAt === null || rec.startedAt < firstAt) firstAt = rec.startedAt
  }
  const activeDays = days.size
  return {
    count: list.length,
    totalSec,
    activeDays,
    avgPerActiveDaySec: activeDays > 0 ? totalSec / activeDays : 0,
    firstAt,
  }
}

export function startOfMonth(ts: number): number {
  const d = new Date(ts)
  return new Date(d.getFullYear(), d.getMonth(), 1).getTime()
}

export function dayRange(ts: number): PeriodRange {
  const start = startOfDay(ts)
  return {
    start,
    end: addDays(start, 1),
  }
}

/** 周一为一周的第一天 */
export function weekRange(ts: number): PeriodRange {
  const start = startOfWeek(ts)
  return {
    start,
    end: addDays(start, 7),
  }
}

export function monthRange(ts: number): PeriodRange {
  const d = new Date(ts)
  return {
    start: new Date(d.getFullYear(), d.getMonth(), 1).getTime(),
    end: new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime(),
  }
}

export function rangeOf(period: Exclude<PeriodType, 'custom'>, anchor: number): PeriodRange {
  if (period === 'week') return weekRange(anchor)
  if (period === 'month') return monthRange(anchor)
  return dayRange(anchor)
}

/** 前后移动一个周期的锚点；月按「当月 1 号」移动，避免 31 号跨月溢出 */
export function shiftAnchor(anchor: number, period: Exclude<PeriodType, 'custom'>, dir: 1 | -1): number {
  if (period === 'day') return addDays(anchor, dir)
  if (period === 'week') return addDays(anchor, dir * 7)
  const d = new Date(anchor)
  return new Date(d.getFullYear(), d.getMonth() + dir, 1).getTime()
}

/** 自定义日期范围（startKey / endKey 为 yyyy-MM-dd，含两端）；超过上限时从终点往前截断 */
export function customRange(startKey: string, endKey: string): PeriodRange | null {
  const s = parseDayKey(startKey)
  const e = parseDayKey(endKey)
  if (!s || !e) return null
  let start = s.getTime()
  let endTs = e.getTime()
  if (endTs < start) {
    const swap = start
    start = endTs
    endTs = swap
  }
  const minStart = addDays(endTs, -(MAX_CUSTOM_DAYS - 1))
  if (start < minStart) start = minStart
  return {
    start,
    end: addDays(endTs, 1),
  }
}

export function periodTotals(list: SessionRecord[], range: PeriodRange): { sec: number, count: number } {
  let sec = 0
  let count = 0
  for (const rec of list) {
    if (rec.finishedAt < range.start || rec.finishedAt >= range.end) continue
    sec += rec.durationSec
    count += 1
  }
  return {
    sec,
    count,
  }
}

/** 落在范围内的记录，最新在前 */
export function recordsInRange(list: SessionRecord[], range: PeriodRange): SessionRecord[] {
  return list
    .filter((rec) => rec.finishedAt >= range.start && rec.finishedAt < range.end)
    .sort((a, b) => b.finishedAt - a.finishedAt)
}

/** 范围内每天的专注秒数（按 finishedAt 归日） */
export function dailySeries(list: SessionRecord[], range: PeriodRange): DayPoint[] {
  const points: DayPoint[] = []
  const index = new Map<string, number>()
  for (let ts = range.start; ts < range.end; ts = addDays(ts, 1)) {
    const key = dayKey(ts)
    index.set(key, points.length)
    points.push({
      key,
      ts,
      sec: 0,
    })
  }
  for (const rec of list) {
    if (rec.finishedAt < range.start || rec.finishedAt >= range.end) continue
    const i = index.get(dayKey(rec.finishedAt))
    if (i !== undefined) points[i].sec += rec.durationSec
  }
  return points
}

/**
 * 范围内专注时长按一天 12 个时段（每段 2 小时）的分布。
 * 一条记录按其墙钟跨度把有效时长按比例分摊到经过的时段，跨天记录记在对应的钟点上。
 */
export function hourSeries(list: SessionRecord[], range: PeriodRange): number[] {
  const buckets = Array.from({ length: HOUR_BUCKET_COUNT }, () => 0)
  for (const rec of list) {
    if (rec.finishedAt < range.start || rec.finishedAt >= range.end) continue
    const start = rec.startedAt
    const end = Math.max(rec.finishedAt, start + 1)
    const weight = rec.durationSec / (end - start)
    let cursor = start
    let guard = 0
    while (cursor < end && guard < 24 * 366) {
      guard += 1
      const d = new Date(cursor)
      const boundary = new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours() + 1).getTime()
      const segEnd = Math.min(end, boundary)
      const bucket = Math.floor(d.getHours() / HOURS_PER_BUCKET)
      const safe = Math.min(HOUR_BUCKET_COUNT - 1, Math.max(0, bucket))
      buckets[safe] += (segEnd - cursor) * weight
      cursor = segEnd
    }
  }
  return buckets.map((sec) => Math.round(sec))
}

/** 最大值下标；全为 0 时返回 -1 */
export function argMax(values: number[]): number {
  let best = -1
  let bestValue = 0
  for (let i = 0; i < values.length; i += 1) {
    if (values[i] > bestValue) {
      bestValue = values[i]
      best = i
    }
  }
  return best
}
