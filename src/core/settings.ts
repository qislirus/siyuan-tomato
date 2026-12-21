import type {
  DailyWriteMode,
  TomatoSettings,
} from '@/types/tomato'
import { reactive } from 'vue'
import { sanitizeInline } from '@/utils/format'
import { saveNow } from './storage'

export const MIN_MINUTES = 1
export const MAX_MINUTES = 600

export const DEFAULT_SETTINGS: TomatoSettings = {
  defaultMode: 'countdown',
  defaultMinutes: 25,
  presets: [15, 25, 45, 60],
  sound: true,
  dailyWriteMode: 'ask',
  dailyNotebook: '',
}

export const settings = reactive<TomatoSettings>({
  ...DEFAULT_SETTINGS,
  presets: [...DEFAULT_SETTINGS.presets],
})

const WRITE_MODES: DailyWriteMode[] = ['ask', 'auto', 'manual']

export function normalizeMinutes(value: unknown, fallback: number): number {
  const n = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(n)) return fallback
  const rounded = Math.round(n)
  return rounded >= MIN_MINUTES && rounded <= MAX_MINUTES ? rounded : fallback
}

export function normalizePresets(value: unknown): number[] {
  if (!Array.isArray(value)) return [...DEFAULT_SETTINGS.presets]
  const list = [...new Set(
    value
      .map((item) => normalizeMinutes(item, 0))
      .filter((item) => item >= MIN_MINUTES && item <= MAX_MINUTES),
  )].sort((a, b) => a - b)
  return list.length ? list : [...DEFAULT_SETTINGS.presets]
}

export function hydrateSettings(raw: unknown) {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  settings.defaultMode = obj.defaultMode === 'countup' ? 'countup' : 'countdown'
  settings.defaultMinutes = normalizeMinutes(obj.defaultMinutes, DEFAULT_SETTINGS.defaultMinutes)
  settings.presets = normalizePresets(obj.presets)
  settings.sound = typeof obj.sound === 'boolean' ? obj.sound : DEFAULT_SETTINGS.sound
  settings.dailyWriteMode = WRITE_MODES.includes(obj.dailyWriteMode as DailyWriteMode)
    ? (obj.dailyWriteMode as DailyWriteMode)
    : DEFAULT_SETTINGS.dailyWriteMode
  settings.dailyNotebook = typeof obj.dailyNotebook === 'string' ? sanitizeInline(obj.dailyNotebook, 64) : ''
}

export function serializeSettings() {
  return {
    version: 1,
    defaultMode: settings.defaultMode,
    defaultMinutes: settings.defaultMinutes,
    presets: [...settings.presets],
    sound: settings.sound,
    dailyWriteMode: settings.dailyWriteMode,
    dailyNotebook: settings.dailyNotebook,
  }
}

export function persistSettings() {
  saveNow('settings', serializeSettings())
}

export function updateSettings(patch: Partial<TomatoSettings>) {
  Object.assign(settings, patch)
  persistSettings()
}

/** 解析「15, 25, 45」这类文本；非法项忽略，全部非法时回退默认预设 */
export function parsePresetsText(text: string): number[] {
  const parts = String(text ?? '').split(/[,，、\s]+/).filter(Boolean)
  const list = [...new Set(
    parts
      .map((part) => normalizeMinutes(part, 0))
      .filter((item) => item >= MIN_MINUTES && item <= MAX_MINUTES),
  )].sort((a, b) => a - b)
  return list.length ? list : [...DEFAULT_SETTINGS.presets]
}

export function formatPresetsText(list: number[]): string {
  return list.join(', ')
}
