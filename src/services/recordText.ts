import type { SessionRecord } from '@/types/tomato'
import { t } from '@/core/i18n'
import {
  formatDurationText,
  formatMonthDay,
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

/** 状态图标：正向计时 ⏱️；倒计时提前结束 ⚡；正常完成 🍅 */
export function statusEmoji(rec: Pick<SessionRecord, 'mode' | 'completed'>): string {
  if (rec.mode === 'countup') return '⏱️'
  if (!rec.completed) return '⚡'
  return '🍅'
}

/** 任务名会放进 **加粗** 里，转义会破坏行内样式的 markdown 字符 */
function escapeInlineMd(text: string): string {
  return text.replace(/[\\*_`~]/g, '\\$&')
}

/** 展示用标签，同时作为插入笔记时块引用的锚文本 */
export function buildRecordLabel(
  rec: Pick<SessionRecord, 'mode' | 'startedAt' | 'finishedAt' | 'durationSec' | 'completed' | 'task'>,
): string {
  const range = formatTimeRange(rec.startedAt, rec.finishedAt)
  const dur = `${durationText(rec.durationSec)}${durationSuffix(rec)}`
  const parts = [`${statusEmoji(rec)} ${range}`, dur]
  const task = sanitizeInline(rec.task, 80)
  if (task) parts.push(task)
  return parts.join(' · ')
}

/**
 * 写入日记 / 文档的 markdown 提示块（Callout）：
 * 标题行为状态图标 + 加粗的专注日期（月日，不含年份）与起止时间、时长，正文行为加粗的任务名。
 * 日期按结束时间归属，与历史分组 / 统计 / 日记归属日一致。
 * 提示块必须带非空正文行，未填写任务时用占位文本。
 */
export function buildRecordLine(rec: SessionRecord): string {
  const date = formatMonthDay(rec.finishedAt)
  const range = formatTimeRange(rec.startedAt, rec.finishedAt)
  const dur = `${durationText(rec.durationSec)}${durationSuffix(rec)}`
  const task = sanitizeInline(rec.task, 80)
  const body = task ? `**${escapeInlineMd(task)}**` : `*${t('record.noTask')}*`
  return `> [!TIP] ${statusEmoji(rec)} **${date} ${range} · ${dur}**\n> ${body}`
}

/** 指向记录块本身的块引用：((recordBlockId "锚文本"))；无记录块 id 时为空字符串 */
export function buildRecordRef(rec: SessionRecord): string {
  if (!rec.recordBlockId) return ''
  const anchor = sanitizeAnchor(rec.label || buildRecordLabel(rec), 100)
  return anchor ? `((${rec.recordBlockId} "${anchor}"))` : `((${rec.recordBlockId}))`
}
