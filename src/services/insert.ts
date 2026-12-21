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
import { sanitizeAnchor } from '@/utils/format'
import { buildRecordLabel } from './recordText'

/** 把记录的块引用超链接插入当前笔记的光标处 */
export function insertRecordRef(rec: SessionRecord): void {
  if (!rec.recordBlockId) {
    toast(t('toast.notWrittenYet'), 'info', 2500)
    return
  }
  const anchor = sanitizeAnchor(rec.label || buildRecordLabel(rec), 100)
  const data = anchor ? `((${rec.recordBlockId} "${anchor}"))` : `((${rec.recordBlockId}))`
  let status = 'failed'
  try {
    status = insertContent({
      data,
      dataType: 'markdown',
    }).status
  } catch (err) {
    console.warn('[siyuan-tomato] insertContent 失败', err)
  }
  switch (status) {
    case 'inserted':
      toast(t('toast.inserted'), 'info', 2000)
      break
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
