import type { Plugin } from 'siyuan'

export type StorageName = 'settings' | 'timer' | 'records'

const IO_TIMEOUT = 6000

interface Slot {
  timer: ReturnType<typeof setTimeout> | null
  payload: unknown
  hasPayload: boolean
  chain: Promise<void>
}

const slots: Record<StorageName, Slot> = {
  settings: createSlot(),
  timer: createSlot(),
  records: createSlot(),
}

let pluginRef: Plugin | null = null

function createSlot(): Slot {
  return {
    timer: null,
    payload: null,
    hasPayload: false,
    chain: Promise.resolve(),
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms)
    promise.then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      (err) => {
        clearTimeout(timer)
        reject(err)
      },
    )
  })
}

function isBadResponse(res: unknown): boolean {
  return !!res && typeof res === 'object' && 'code' in res && (res as { code: number }).code !== 0
}

async function saveWithTimeout(payload: unknown, name: StorageName): Promise<void> {
  if (!pluginRef) return
  const plugin = pluginRef
  try {
    const res = await withTimeout(Promise.resolve(plugin.saveData(name, payload)), IO_TIMEOUT)
    if (isBadResponse(res)) console.warn('[siyuan-tomato] saveData 返回异常', name, res)
  } catch (err) {
    console.warn('[siyuan-tomato] saveData 失败', name, err)
  }
}

function write(name: StorageName, payload: unknown) {
  const slot = slots[name]
  if (slot.timer) {
    clearTimeout(slot.timer)
    slot.timer = null
  }
  slot.payload = payload
  slot.hasPayload = true
  slot.chain = slot.chain.then(async () => {
    if (!slot.hasPayload) return
    slot.hasPayload = false
    await saveWithTimeout(slot.payload, name)
  })
}

export function bindStorage(plugin: Plugin) {
  pluginRef = plugin
}

async function readRaw(name: StorageName): Promise<unknown> {
  if (!pluginRef) return null
  try {
    const data = await withTimeout(Promise.resolve(pluginRef.loadData(name)), IO_TIMEOUT)
    return data ?? null
  } catch (err) {
    console.warn('[siyuan-tomato] loadData 失败', name, err)
    return null
  }
}

export interface RawStorage {
  settings: unknown
  timer: unknown
  records: unknown
}

export async function loadRawAll(): Promise<RawStorage> {
  const [settings, timer, records] = await Promise.all([
    readRaw('settings'),
    readRaw('timer'),
    readRaw('records'),
  ])
  return {
    settings,
    timer,
    records,
  }
}

/** 设置、记录等低频变更直接写（内部仍按文件串行，防乱序覆盖） */
export function saveNow(name: StorageName, payload: unknown) {
  write(name, payload)
}

/** 高频变更（如输入任务名）延迟合并写入 */
export function saveDebounced(name: StorageName, payload: unknown, delay = 400) {
  const slot = slots[name]
  slot.payload = payload
  slot.hasPayload = true
  if (slot.timer) clearTimeout(slot.timer)
  slot.timer = setTimeout(() => {
    slot.timer = null
    write(name, slot.payload)
  }, delay)
}

/** 插件卸载时同步发出尚未落盘的写入 */
export function flushAll() {
  for (const name of Object.keys(slots) as StorageName[]) {
    const slot = slots[name]
    if (slot.timer) {
      clearTimeout(slot.timer)
      slot.timer = null
    }
    if (slot.hasPayload) {
      slot.hasPayload = false
      void saveWithTimeout(slot.payload, name)
    }
  }
}
