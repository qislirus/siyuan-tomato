import type { SessionRecord } from '@/types/tomato'
import {
  confirm,
  Plugin,
  Setting,
} from 'siyuan'
import { lsNotebooks } from '@/api'
import { appReady } from '@/core/appState'
import {
  setPluginInstance,
  t,
  tf,
} from '@/core/i18n'
import { hydrateRecords } from '@/core/records'
import {
  DEFAULT_SETTINGS,
  formatPresetsText,
  hydrateSettings,
  MAX_MINUTES,
  MIN_MINUTES,
  normalizeMinutes,
  parsePresetsText,
  settings,
  updateSettings,
} from '@/core/settings'
import {
  bindStorage,
  flushAll,
  loadRawAll,
} from '@/core/storage'
import {
  disposeTimerRuntime,
  finishTimer,
  hydrateTimer,
  initTimerRuntime,
  restoreTimer,
  setSessionHandler,
  syncIdleWithSettings,
  timer,
  toggleTimer,
} from '@/core/timer'
import {
  mountDockApp,
  unmountAll,
} from '@/main'
import { writeRecordToDaily } from '@/services/dailyNote'
import { durationText } from '@/services/recordText'
import {
  dayKey,
  escapeHtml,
  formatTimeRange,
} from '@/utils/format'
import '@/index.scss'

/** 自绘图标（24 网格、单色 currentColor），由 addIcons 注入思源全局 sprite */
const TOMATO_ICONS = `
<symbol id="iconTomato" viewBox="0 0 24 24">
  <path fill="currentColor" d="M12 9.1c4.2 0 7.6 2.5 7.6 6.2 0 3.9-3.3 6.9-7.6 6.9s-7.6-3-7.6-6.9c0-3.7 3.4-6.2 7.6-6.2Z"/>
  <path fill="currentColor" d="M12 8.7c-1.5 0-2.8-.6-3.8-1.8-.4-.5-.7-1-1-1.6 1.2.2 2.3.6 3.2 1.3-.2-.9-.2-1.8.1-2.7.6.7 1.1 1.5 1.4 2.4.3-.9.8-1.7 1.4-2.4.3.9.3 1.8.1 2.7.9-.7 2-1.1 3.2-1.3-.3.6-.6 1.1-1 1.6-1 1.2-2.3 1.8-3.6 1.8Z"/>
</symbol>
<symbol id="iconTomatoSliders" viewBox="0 0 24 24">
  <g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4 7h9M17 7h3M4 17h3M11 17h9"/>
    <circle cx="15" cy="7" r="2"/>
    <circle cx="9" cy="17" r="2"/>
  </g>
</symbol>
<symbol id="iconTomatoInsert" viewBox="0 0 24 24">
  <g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M20 5v6a3 3 0 0 1-3 3H6"/>
    <path d="m10 10-4 4 4 4"/>
  </g>
</symbol>
<symbol id="iconTomatoOpen" viewBox="0 0 24 24">
  <g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M7 17 17 7"/>
    <path d="M8 7h9v9"/>
  </g>
</symbol>
<symbol id="iconTomatoRetry" viewBox="0 0 24 24">
  <g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4 12a8 8 0 0 1 14-5.3L20 8"/>
    <path d="M20 4v4h-4"/>
    <path d="M20 12a8 8 0 0 1-14 5.3L4 16"/>
    <path d="M4 20v-4h4"/>
  </g>
</symbol>
<symbol id="iconTomatoNote" viewBox="0 0 24 24">
  <g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <rect x="5.5" y="3.5" width="13" height="17" rx="2.5"/>
    <path d="M9 8.5h6M9 12h6M9 15.5h3.5"/>
  </g>
</symbol>
<symbol id="iconTomatoDoc" viewBox="0 0 24 24">
  <g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M6.5 3.5h7l4 4V19a1.5 1.5 0 0 1-1.5 1.5h-9.5A1.5 1.5 0 0 1 5 19V5a1.5 1.5 0 0 1 1.5-1.5Z"/>
    <path d="M13.5 3.5v4h4"/>
    <path d="M9 12.5h6M9 16h4"/>
  </g>
</symbol>
<symbol id="iconTomatoCheck" viewBox="0 0 24 24">
  <path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="m5 12.5 4.5 4.5L19 7.5"/>
</symbol>
<symbol id="iconTomatoTrash" viewBox="0 0 24 24">
  <g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4.5 7h15"/>
    <path d="M9.5 7V5.5A1.5 1.5 0 0 1 11 4h2a1.5 1.5 0 0 1 1.5 1.5V7"/>
    <path d="m6.5 7 .8 11.2A1.8 1.8 0 0 0 9.1 20h5.8a1.8 1.8 0 0 0 1.8-1.8L17.5 7"/>
    <path d="M10 11v5M14 11v5"/>
  </g>
</symbol>
<symbol id="iconTomatoBack" viewBox="0 0 24 24">
  <g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M19 12H5"/>
    <path d="m11 6-6 6 6 6"/>
  </g>
</symbol>
<symbol id="iconTomatoChevronLeft" viewBox="0 0 24 24">
  <path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="m14.5 6-6 6 6 6"/>
</symbol>
<symbol id="iconTomatoChevronRight" viewBox="0 0 24 24">
  <path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="m9.5 6 6 6-6 6"/>
</symbol>
<symbol id="iconTomatoChevronDown" viewBox="0 0 24 24">
  <path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="m6 9.5 6 6 6-6"/>
</symbol>
`

interface SelectOption {
  value: string
  label: string
}

function createSelect(options: SelectOption[], value: string, onChange: (value: string) => void): HTMLSelectElement {
  const select = document.createElement('select')
  select.className = 'b3-select fn__size200'
  for (const option of options) {
    const el = document.createElement('option')
    el.value = option.value
    el.textContent = option.label
    select.appendChild(el)
  }
  select.value = value
  select.addEventListener('change', () => onChange(select.value))
  return select
}

export default class PluginTomato extends Plugin {
  private notebookSelect: HTMLSelectElement | null = null

  async onload() {
    setPluginInstance(this)
    bindStorage(this)
    setSessionHandler(this.handleSessionFinished)
    this.addIcons(TOMATO_ICONS)
    this.addDock({
      config: {
        position: 'LeftBottom',
        size: {
          width: 300,
          height: 0,
        },
        icon: 'iconTomato',
        title: t('dockTitle'),
        hotkey: '',
      },
      data: {},
      type: 'tomato_dock',
      resize() {},
      update() {},
      destroy: () => {
        unmountAll()
      },
      init: (custom) => {
        const el = custom?.element as HTMLElement | undefined
        if (el) mountDockApp(el)
      },
    })
    this.addCommand({
      langKey: 'command.toggleTimer',
      hotkey: '⌥⇧T',
      execute: () => {
        toggleTimer()
      },
    })
    this.addCommand({
      langKey: 'command.finishTimer',
      execute: () => {
        if (timer.status !== 'idle') finishTimer()
      },
    })
    this.setupSetting()
    initTimerRuntime()
    await this.loadPluginData()
  }

  onunload() {
    setSessionHandler(null)
    disposeTimerRuntime()
    unmountAll()
    flushAll()
  }

  private handleSessionFinished = (rec: SessionRecord) => {
    const mode = settings.dailyWriteMode
    if (mode === 'auto') {
      void writeRecordToDaily(rec.id)
      return
    }
    if (mode === 'ask') this.promptDailyWrite(rec)
  }

  private promptDailyWrite(rec: SessionRecord) {
    const taskHtml = rec.task ? `<b>${escapeHtml(rec.task)}</b> · ` : ''
    const range = escapeHtml(formatTimeRange(rec.startedAt, rec.finishedAt))
    const dur = escapeHtml(durationText(rec.durationSec))
    const recDay = dayKey(rec.finishedAt)
    const hint = recDay === dayKey(Date.now())
      ? escapeHtml(t('dialog.askHint'))
      : escapeHtml(tf('dialog.askHintPast', { date: recDay }))
    const text = `${taskHtml}${range} · ${dur}<br>${hint}`
    confirm(
      t('dialog.askTitle'),
      text,
      () => {
        void writeRecordToDaily(rec.id)
      },
      undefined,
      false,
      undefined,
      t('dialog.askConfirm'),
    )
  }

  private async loadPluginData() {
    try {
      const raw = await loadRawAll()
      hydrateSettings(raw.settings)
      hydrateRecords(raw.records)
      hydrateTimer(raw.timer)
      restoreTimer()
    } catch (err) {
      console.warn('[siyuan-tomato] 加载数据失败', err)
      syncIdleWithSettings()
    } finally {
      appReady.value = true
    }
  }

  private setupSetting() {
    this.setting = new Setting({
      confirmCallback: () => {
        flushAll()
      },
    })

    const modeSelect = createSelect(
      [
        {
          value: 'countdown',
          label: t('mode.countdown'),
        },
        {
          value: 'countup',
          label: t('mode.countup'),
        },
      ],
      settings.defaultMode,
      (value) => {
        updateSettings({ defaultMode: value === 'countup' ? 'countup' : 'countdown' })
        syncIdleWithSettings()
      },
    )
    this.setting.addItem({
      title: t('settings.defaultMode.title'),
      description: t('settings.defaultMode.description'),
      actionElement: modeSelect,
    })

    const minutesInput = document.createElement('input')
    minutesInput.className = 'b3-text-field fn__size200'
    minutesInput.type = 'number'
    minutesInput.min = String(MIN_MINUTES)
    minutesInput.max = String(MAX_MINUTES)
    minutesInput.step = '1'
    minutesInput.value = String(settings.defaultMinutes)
    minutesInput.addEventListener('change', () => {
      const next = normalizeMinutes(minutesInput.value, settings.defaultMinutes)
      minutesInput.value = String(next)
      updateSettings({ defaultMinutes: next })
      syncIdleWithSettings()
    })
    this.setting.addItem({
      title: t('settings.defaultMinutes.title'),
      description: t('settings.defaultMinutes.description'),
      actionElement: minutesInput,
    })

    const presetsInput = document.createElement('input')
    presetsInput.className = 'b3-text-field fn__size200'
    presetsInput.type = 'text'
    presetsInput.value = formatPresetsText(settings.presets)
    presetsInput.placeholder = formatPresetsText(DEFAULT_SETTINGS.presets)
    presetsInput.addEventListener('change', () => {
      const next = parsePresetsText(presetsInput.value)
      presetsInput.value = formatPresetsText(next)
      updateSettings({ presets: next })
    })
    this.setting.addItem({
      title: t('settings.presets.title'),
      description: t('settings.presets.description'),
      actionElement: presetsInput,
    })

    const soundInput = document.createElement('input')
    soundInput.className = 'b3-switch fn__flex-center'
    soundInput.type = 'checkbox'
    soundInput.checked = settings.sound
    soundInput.addEventListener('change', () => {
      updateSettings({ sound: soundInput.checked })
    })
    this.setting.addItem({
      title: t('settings.sound.title'),
      description: t('settings.sound.description'),
      actionElement: soundInput,
    })

    const writeSelect = createSelect(
      [
        {
          value: 'ask',
          label: t('settings.write.ask'),
        },
        {
          value: 'auto',
          label: t('settings.write.auto'),
        },
        {
          value: 'manual',
          label: t('settings.write.manual'),
        },
      ],
      settings.dailyWriteMode,
      (value) => {
        const mode = value === 'auto' || value === 'manual' || value === 'ask' ? value : 'ask'
        updateSettings({ dailyWriteMode: mode })
      },
    )
    this.setting.addItem({
      title: t('settings.dailyWriteMode.title'),
      description: t('settings.dailyWriteMode.description'),
      actionElement: writeSelect,
    })

    const notebookSelect = createSelect(
      [
        {
          value: '',
          label: t('settings.dailyNotebookAuto'),
        },
      ],
      settings.dailyNotebook,
      (value) => {
        updateSettings({ dailyNotebook: value })
      },
    )
    this.notebookSelect = notebookSelect
    this.setting.addItem({
      title: t('settings.dailyNotebook.title'),
      description: t('settings.dailyNotebook.description'),
      actionElement: notebookSelect,
    })
    void this.refreshNotebookSelect()
  }

  private async refreshNotebookSelect() {
    const select = this.notebookSelect
    if (!select) return
    try {
      const res = await lsNotebooks()
      const notebooks = (res?.notebooks ?? []).filter((nb) => nb && !nb.closed)
      const current = settings.dailyNotebook
      select.innerHTML = ''
      const auto = document.createElement('option')
      auto.value = ''
      auto.textContent = t('settings.dailyNotebookAuto')
      select.appendChild(auto)
      let matched = false
      for (const nb of notebooks) {
        const option = document.createElement('option')
        option.value = nb.id
        option.textContent = nb.name
        select.appendChild(option)
        if (nb.id === current) matched = true
      }
      select.value = matched ? current : ''
    } catch (err) {
      console.warn('[siyuan-tomato] 刷新笔记本下拉失败', err)
    }
  }
}
