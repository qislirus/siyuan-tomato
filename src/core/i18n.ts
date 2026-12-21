import type { Plugin } from 'siyuan'
import { showMessage } from 'siyuan'

let pluginRef: Plugin | null = null

export const TOAST_ID = 'siyuan-tomato'

export function setPluginInstance(plugin: Plugin) {
  pluginRef = plugin
}

export function getPluginInstance(): Plugin | null {
  return pluginRef
}

/** 读取当前语言的文案；找不到时回退到 key 本身 */
export function t(key: string): string {
  const value = pluginRef?.i18n?.[key]
  return typeof value === 'string' && value !== '' ? value : key
}

/** 读取文案并替换 {name} 占位符 */
export function tf(key: string, params: Record<string, string | number>): string {
  let text = t(key)
  for (const [name, value] of Object.entries(params)) {
    text = text.split(`{${name}}`).join(String(value))
  }
  return text
}

/** 统一 id 的 toast，避免连续事件叠出多条提示 */
export function toast(text: string, type: 'info' | 'error' = 'info', timeout = 3000) {
  showMessage(text, timeout, type, TOAST_ID)
}
