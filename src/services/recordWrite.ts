import type {
  RecordTarget,
  SessionRecord,
} from '@/types/tomato'
import {
  appendBlockRaw,
  getBlockByID,
} from '@/api'
import {
  t,
  tf,
  toast,
} from '@/core/i18n'
import {
  getRecord,
  records,
  updateRecord,
} from '@/core/records'
import {
  settings,
  updateSettings,
} from '@/core/settings'
import {
  dayKey,
  sanitizeInline,
} from '@/utils/format'
import {
  appendLineToDaily,
  extractBlockId,
  resetDailyNotebookCache,
  responseError,
} from './dailyNote'
import { tagRecordBlock } from './recordBlock'
import { buildRecordLine } from './recordText'

const inflight = new Set<string>()

function errorText(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err)
  return sanitizeInline(raw, 120) || 'unknown error'
}

interface TargetDoc {
  id: string
  title: string
}

/** 校验目标文档：已选择、存在且是文档块；顺带刷新缓存的标题 */
async function requireTargetDoc(): Promise<TargetDoc> {
  const docId = settings.recordDocId
  if (!docId) throw new Error(t('toast.docNotChosen'))
  let block: Block | undefined
  try {
    block = await getBlockByID(docId)
  } catch {
    block = undefined
  }
  if (!block || block.type !== 'd') throw new Error(t('toast.docNotFound'))
  const title = sanitizeInline(block.content ?? '', 80) || settings.recordDocTitle
  if (title && title !== settings.recordDocTitle) updateSettings({ recordDocTitle: title })
  return {
    id: docId,
    title,
  }
}

/** 把一段 markdown 追加到指定文档末尾，返回新块 id */
async function appendMarkdownToDoc(docId: string, markdown: string): Promise<string> {
  const res = await appendBlockRaw('markdown', markdown, docId)
  if (!res || res.code !== 0) throw new Error(responseError(res, 'appendBlock'))
  const blockId = extractBlockId(res)
  if (!blockId) throw new Error('appendBlock: missing block id')
  return blockId
}

function targetTitle(docTitle: string): string {
  return sanitizeInline(docTitle, 80) || t('settings.recordDoc.untitled')
}

function notifySuccess(target: RecordTarget, docTitle: string, rec: SessionRecord) {
  const targetDay = dayKey(rec.finishedAt)
  const isToday = targetDay === dayKey(Date.now())
  const msg = target === 'doc'
    ? tf('toast.docWritten', { title: targetTitle(docTitle) })
    : (isToday ? t('toast.dailyWritten') : tf('toast.dailyWrittenPast', { date: targetDay }))
  toast(msg, 'info', 3000)
}

/**
 * 把一条记录写入当前「写入位置」（提示块 markdown）：
 * - daily：写入日记（今天走 appendDailyNoteBlock，过去某天走 createDailyNote + appendBlock）
 * - doc：追加到指定文档末尾
 */
export async function writeRecord(recordId: string): Promise<boolean> {
  const rec = getRecord(recordId)
  if (!rec) return false
  if (inflight.has(recordId)) return false
  if (rec.dailyWritten && rec.recordBlockId) return true
  inflight.add(recordId)
  const target = settings.recordTarget
  let docTitle = ''
  try {
    if (target === 'doc') {
      const doc = await requireTargetDoc()
      docTitle = doc.title
      const blockId = await appendMarkdownToDoc(doc.id, buildRecordLine(rec))
      await tagRecordBlock(blockId)
      updateRecord(recordId, {
        recordBlockId: blockId,
        dailyWritten: true,
        writtenTarget: 'doc',
        dailyError: undefined,
      })
    } else {
      const blockId = await appendLineToDaily(rec)
      updateRecord(recordId, {
        recordBlockId: blockId,
        dailyWritten: true,
        writtenTarget: 'daily',
        dailyError: undefined,
      })
    }
    notifySuccess(target, docTitle, rec)
    return true
  } catch (err) {
    if (target !== 'doc') resetDailyNotebookCache()
    const msg = errorText(err)
    updateRecord(recordId, {
      dailyWritten: false,
      dailyError: msg,
    })
    toast(tf('toast.writeFailed', { msg }), 'error', 4000)
    return false
  } finally {
    inflight.delete(recordId)
  }
}

/**
 * 给已有记录的提示块补打样式标记（旧版本写入的块没有标记）；
 * 已删除的块会失败，静默忽略。插件加载后调用一次即可。
 */
export async function ensureRecordBlockTags(): Promise<void> {
  const targets = records.value
    .filter((rec) => rec.dailyWritten && rec.recordBlockId)
    .map((rec) => rec.recordBlockId)
  if (!targets.length) return
  await Promise.all(targets.map((id) => tagRecordBlock(id)))
}
