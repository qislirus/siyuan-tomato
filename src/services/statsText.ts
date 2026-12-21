import {
  t,
  tf,
} from '@/core/i18n'
import { HOURS_PER_BUCKET } from '@/core/stats'
import { minutesOf } from '@/utils/format'

export interface DurationPart {
  num: string
  unit: string
}

/** 秒 → 小时/分钟分段（大号数字展示用）；0 显示 0 分钟 */
export function durationParts(sec: number): DurationPart[] {
  const totalMin = minutesOf(sec)
  const hours = Math.floor(totalMin / 60)
  const minutes = totalMin % 60
  const parts: DurationPart[] = []
  if (hours > 0) {
    parts.push({
      num: String(hours),
      unit: t('unit.hour'),
    })
  }
  if (minutes > 0 || hours === 0) {
    parts.push({
      num: String(minutes),
      unit: t('unit.minute'),
    })
  }
  return parts
}

/** 「37 小时 50 分钟」/「25 分钟」 */
export function durationFullText(sec: number): string {
  return durationParts(sec).map((part) => `${part.num} ${part.unit}`).join(' ')
}

/** 日均时长（分钟数）；没有记录时为 0 */
export function avgDayMinutes(avgSec: number): number {
  if (!(avgSec > 0)) return 0
  return Math.max(1, Math.round(avgSec / 60))
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`
}

/** 时段下标 → 「14:00–16:00」 */
export function hourBucketLabel(index: number): string {
  const start = index * HOURS_PER_BUCKET
  const end = start + HOURS_PER_BUCKET
  return `${pad2(start)}:00–${pad2(end)}:00`
}

export function countText(count: number): string {
  return count === 1 ? t('stats.countOne') : tf('stats.count', { n: count })
}
