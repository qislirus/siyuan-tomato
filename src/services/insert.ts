import type { SessionRecord } from '@/types/tomato'
import {
  insertContent,
  openTab,
} from 'siyuan'
import {
  getPluginInstance,
  t,
  toast,
} from '@/core/i18n'
import { formatTimeRange } from '@/utils/format'
import {
  markRecordBlockInDom,
  tagRecordBlockWhenReady,
} from './recordBlock'
import { buildRecordLine } from './recordText'

const CALLOUT_SELECTOR = '.protyle-wysiwyg .callout[data-node-id]'
const SEEK_INTERVAL = 40
const SEEK_TIMEOUT = 1500

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}

/** 界面里已有的提示块 id，插入前记录，用来识别插入后新出现的那一个 */
function calloutIds(): Set<string> {
  const ids = new Set<string>()
  document.querySelectorAll<HTMLElement>(CALLOUT_SELECTOR).forEach((el) => {
    const id = el.getAttribute('data-node-id')
    if (id) ids.add(id)
  })
  return ids
}

/** 插入后新出现的提示块：优先匹配本次记录的时间段文本，否则取第一个新提示块 */
function newCallout(before: Set<string>, range: string): HTMLElement | undefined {
  let first: HTMLElement | undefined
  for (const el of Array.from(document.querySelectorAll<HTMLElement>(CALLOUT_SELECTOR))) {
    const id = el.getAttribute('data-node-id') || ''
    if (!id || before.has(id)) continue
    if (el.textContent?.includes(range)) return el
    first ??= el
  }
  return first
}

async function waitForNewCallout(before: Set<string>, range: string): Promise<HTMLElement | undefined> {
  const deadline = Date.now() + SEEK_TIMEOUT
  for (;;) {
    const el = newCallout(before, range)
    if (el) return el
    if (Date.now() >= deadline) return undefined
    await sleep(SEEK_INTERVAL)
  }
}

/**
 * 把记录以提示块（Callout）卡片的形式直接插入当前笔记的光标处。
 * 不要求记录已写入日记 / 指定文档：内容取自记录本身，插入后立刻套用插件的记录样式
 * （DOM 补属性 + 块属性落库）。
 */
export async function insertRecordCard(rec: SessionRecord): Promise<void> {
  const data = buildRecordLine(rec)
  const range = formatTimeRange(rec.startedAt, rec.finishedAt)
  const before = calloutIds()
  let status = 'failed'
  try {
    status = insertContent({
      data,
      dataType: 'markdown',
    }).status
  } catch (err) {
    console.warn('[siyuan-tomato] insertContent 失败', err)
  }
  if (status !== 'inserted') {
    switch (status) {
      case 'no-editor':
        toast(t('toast.insertNoEditor'), 'info', 3000)
        break
      case 'readonly':
        toast(t('toast.insertReadonly'), 'info', 3000)
        break
      case 'invalid-range':
      case 'unsupported-range':
        toast(t('toast.insertBadRange'), 'info', 3000)
        break
      default:
        toast(t('toast.insertFailed'), 'error', 3000)
        break
    }
    return
  }
  toast(t('toast.inserted'), 'info', 2000)
  const el = await waitForNewCallout(before, range)
  const blockId = el?.getAttribute('data-node-id') || ''
  if (!blockId) return
  // 先补 DOM 属性让样式立刻生效；块属性等内核收到插入事务后再写入（带重试）
  markRecordBlockInDom(blockId)
  await tagRecordBlockWhenReady(blockId)
}

/** 打开并定位到指定块（日记里的记录块、或关联文档） */
export function openBlock(id: string): void {
  const plugin = getPluginInstance()
  if (!id || !plugin) return
  try {
    openTab({
      app: plugin.app,
      doc: { id },
    })
  } catch (err) {
    console.warn('[siyuan-tomato] openTab 失败', err)
  }
}
