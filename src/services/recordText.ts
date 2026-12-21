import type { SessionRecord } from '@/types/tomato'
import { t } from '@/core/i18n'
import {
  formatDurationText,
  formatTimeRange,
  sanitizeAnchor,
  sanitizeInline,
} from '@/utils/format'

/** 秒 → 「N 分钟」/「N 秒」（走 i18n 单位） */
export function durationText(durationSec: number): string {
  return formatDurationText(durationSec, t('record.minutes'), t('record.seconds'))
}

export function durationSuffix(rec: Pick<SessionRecord, 'mode' | 'completed'>): string {
  if (rec.mode === 'countup') return t('record.countUpSuffix')
  if (!rec.completed) return t('record.earlySuffix')
  return ''
}

/** 展示用标签，同时作为日记中记录块的文本与插入笔记时的块引用锚文本 */
export function buildRecordLabel(
  rec: Pick<SessionRecord, 'mode' | 'startedAt' | 'finishedAt' | 'durationSec' | 'completed' | 'task'>,
): string {
  const range = formatTimeRange(rec.startedAt, rec.finishedAt)
  const dur = `${durationText(rec.durationSec)}${durationSuffix(rec)}`
  const parts = [`🍅 ${range}`, dur]
  const task = sanitizeInline(rec.task, 80)
  if (task) parts.push(task)
  return parts.join(' · ')
}

/** 关联文档的块引用；无文档或标题为空时退化 */
export function buildDocRef(rec: Pick<SessionRecord, 'docId' | 'docTitle'>): string {
  if (!rec.docId) return ''
  const anchor = sanitizeAnchor(rec.docTitle, 80)
  return anchor ? `((${rec.docId} "${anchor}"))` : `((${rec.docId}))`
}

/** 写入日记的一行 markdown（列表项） */
export function buildRecordLine(rec: SessionRecord): string {
  const label = rec.label || buildRecordLabel(rec)
  const ref = buildDocRef(rec)
  return `- ${label}${ref ? ` · ${ref}` : ''}`
}
