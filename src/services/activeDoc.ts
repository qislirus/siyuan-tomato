import { getActiveEditor } from 'siyuan'
import { getBlockByID } from '@/api'
import { sanitizeInline } from '@/utils/format'

const BLOCK_ID_RE = /^\d{14}-[0-9a-z]{7}$/

function docIdOf(editor: ReturnType<typeof getActiveEditor>): string {
  const id = editor?.protyle?.block?.rootID
  return typeof id === 'string' && BLOCK_ID_RE.test(id) ? id : ''
}

/**
 * 当前编辑器中打开的文档 id；拿不到时返回空字符串。
 * 先看 DOM 选区 / 活动窗口所在的编辑器；点击侧边栏按钮（如「开始专注」）后
 * 焦点和选区都不在编辑器里时，用 wndActive = false 回退到当前聚焦的页签。
 */
export function getActiveDocId(): string {
  try {
    const focused = docIdOf(getActiveEditor())
    if (focused) return focused
  } catch (err) {
    console.warn('[siyuan-tomato] getActiveEditor 失败', err)
  }
  try {
    return docIdOf(getActiveEditor(false))
  } catch (err) {
    console.warn('[siyuan-tomato] getActiveEditor(false) 失败', err)
    return ''
  }
}

export interface ActiveDocRef {
  docId: string
  docTitle: string
}

/**
 * 同步快照当前打开的文档。
 * SiYuan 前端拿不到可靠的同步标题，docId 立即返回，标题由 resolveDocTitle 异步补齐。
 */
export function captureActiveDoc(): ActiveDocRef {
  return {
    docId: getActiveDocId(),
    docTitle: '',
  }
}

export async function resolveDocTitle(docId: string): Promise<string> {
  if (!docId) return ''
  try {
    const block = await getBlockByID(docId)
    const title = block?.content || block?.name || ''
    return sanitizeInline(title, 80)
  } catch (err) {
    console.warn('[siyuan-tomato] 查询文档标题失败', err)
    return ''
  }
}
