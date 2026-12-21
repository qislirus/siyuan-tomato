import type { IWebSocketData } from 'siyuan'
import type { SessionRecord } from '@/types/tomato'
import {
  appendBlockRaw,
  appendDailyNoteBlock,
  createDailyNote,
  getNotebookConf,
  lsNotebooks,
} from '@/api'
import {
  t,
  tf,
  toast,
} from '@/core/i18n'
import {
  getRecord,
  updateRecord,
} from '@/core/records'
import { settings } from '@/core/settings'
import {
  dayKey,
  sanitizeInline,
} from '@/utils/format'
import { buildRecordLine } from './recordText'

/** 自动解析的笔记本缓存；仅在「自动」模式下使用，失败时清空 */
let cachedAutoNotebook = ''
const inflight = new Set<string>()

function readLocalDailyNotebookId(): string {
  try {
    const raw = (window as any).siyuan?.storage?.['local-dailynoteid']
    if (typeof raw === 'string' && raw) return raw
    if (raw && typeof raw === 'object') {
      if (typeof raw.id === 'string' && raw.id) return raw.id
      if (typeof raw.notebook === 'string' && raw.notebook) return raw.notebook
    }
  } catch {
    // 读取本地存储失败时回退到后续探测
  }
  return ''
}

async function listOpenNotebooks(): Promise<Notebook[]> {
  try {
    const res = await lsNotebooks()
    const list = res?.notebooks
    if (!Array.isArray(list)) return []
    return list.filter((nb) => nb && !nb.closed)
  } catch (err) {
    console.warn('[siyuan-tomato] 获取笔记本列表失败', err)
    return []
  }
}

/**
 * 解析目标日记笔记本：
 * 设置指定 → 思源本地记录的日记笔记本 → 自动缓存 → 第一个配置了日记路径的 → 第一个打开的笔记本
 */
export async function resolveDailyNotebook(): Promise<string> {
  const open = await listOpenNotebooks()
  if (!open.length) return ''
  const has = (id: string) => open.some((nb) => nb.id === id)
  if (settings.dailyNotebook && has(settings.dailyNotebook)) return settings.dailyNotebook
  const local = readLocalDailyNotebookId()
  if (local && has(local)) {
    cachedAutoNotebook = local
    return local
  }
  if (cachedAutoNotebook && has(cachedAutoNotebook)) return cachedAutoNotebook
  for (const nb of open) {
    try {
      const conf = await getNotebookConf(nb.id)
      const path = conf?.conf?.dailyNoteSavePath
      if (typeof path === 'string' && path.trim()) {
        cachedAutoNotebook = nb.id
        return nb.id
      }
    } catch {
      // 读取该笔记本配置失败，继续尝试下一个
    }
  }
  cachedAutoNotebook = open[0].id
  return cachedAutoNotebook
}

/** 从事务响应里取新插入块的 id：data[0].doOperations[0].id */
function extractBlockId(res: IWebSocketData): string {
  const txs = Array.isArray(res?.data) ? res.data : []
  for (const tx of txs as any[]) {
    const ops = Array.isArray(tx?.doOperations) ? tx.doOperations : []
    for (const op of ops as any[]) {
      if (op && typeof op.id === 'string' && op.id) return op.id
    }
  }
  return ''
}

function responseError(res: IWebSocketData | null | undefined, fallback: string): string {
  const msg = res && typeof (res as any).msg === 'string' ? (res as any).msg : ''
  return msg || fallback
}

async function appendLineToDaily(rec: SessionRecord): Promise<string> {
  const notebook = await resolveDailyNotebook()
  if (!notebook) throw new Error(t('toast.noNotebook'))
  const line = buildRecordLine(rec)
  const targetDay = dayKey(rec.finishedAt)
  const today = dayKey(Date.now())
  if (targetDay === today) {
    const res = await appendDailyNoteBlock(notebook, line, 'markdown')
    if (!res || res.code !== 0) throw new Error(responseError(res, 'appendDailyNoteBlock'))
    const blockId = extractBlockId(res)
    if (!blockId) throw new Error('appendDailyNoteBlock: missing block id')
    return blockId
  }
  // 跨天补记（恢复时已过零点）：先创建或获取目标日期的日记，再追加
  const created = await createDailyNote(notebook, targetDay)
  if (!created || created.code !== 0) throw new Error(responseError(created, 'createDailyNote'))
  const noteId = (created as any)?.data?.id
  if (typeof noteId !== 'string' || !noteId) throw new Error('createDailyNote: missing daily note id')
  const res = await appendBlockRaw('markdown', line, noteId)
  if (!res || res.code !== 0) throw new Error(responseError(res, 'appendBlock'))
  const blockId = extractBlockId(res)
  if (!blockId) throw new Error('appendBlock: missing block id')
  return blockId
}

/** 把一条记录写入日记（今天走 appendDailyNoteBlock，过去某天走 createDailyNote + appendBlock） */
export async function writeRecordToDaily(recordId: string): Promise<boolean> {
  const rec = getRecord(recordId)
  if (!rec) return false
  if (rec.dailyWritten && rec.recordBlockId) return true
  if (inflight.has(recordId)) return false
  inflight.add(recordId)
  const targetDay = dayKey(rec.finishedAt)
  const isToday = targetDay === dayKey(Date.now())
  try {
    const blockId = await appendLineToDaily(rec)
    updateRecord(recordId, {
      recordBlockId: blockId,
      dailyWritten: true,
      dailyError: undefined,
    })
    if (isToday) toast(t('toast.dailyWritten'), 'info', 2500)
    else toast(tf('toast.dailyWrittenPast', { date: targetDay }), 'info', 3000)
    return true
  } catch (err) {
    cachedAutoNotebook = ''
    const raw = err instanceof Error ? err.message : String(err)
    const msg = sanitizeInline(raw, 120) || 'unknown error'
    updateRecord(recordId, {
      dailyWritten: false,
      dailyError: msg,
    })
    toast(tf('toast.dailyWriteFailed', { msg }), 'error', 4000)
    return false
  } finally {
    inflight.delete(recordId)
  }
}
