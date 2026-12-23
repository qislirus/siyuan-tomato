import type {
  RecordAccent,
  RecordBorder,
  RecordTarget,
  SessionRecord,
} from '@/types/tomato'
import {
  confirm,
  Plugin,
  Setting,
} from 'siyuan'
import {
  getBlockByID,
  lsNotebooks,
} from '@/api'
import { appReady } from '@/core/appState'
import {
  setPluginInstance,
  t,
  tf,
} from '@/core/i18n'
import { hydrateRecords } from '@/core/records'
import {
  clearRecordStyle,
  DEFAULT_SETTINGS,
  formatPresetsText,
  hydrateSettings,
  MAX_MINUTES,
  MIN_MINUTES,
  normalizeMinutes,
  parsePresetsText,
  RECORD_ACCENTS,
  RECORD_BORDERS,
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
  openDocPicker,
  unmountAll,
} from '@/main'
import { durationText } from '@/services/recordText'
import {
  ensureRecordBlockTags,
  writeRecord,
} from '@/services/recordWrite'
import {
  dayKey,
  escapeHtml,
  formatTimeRange,
  sanitizeInline,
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
<symbol id="iconTomatoEdit" viewBox="0 0 24 24">
  <g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4.5 19.5h4L19 9l-4-4L4.5 15.5v4Z"/>
    <path d="m15 5 4 4"/>
  </g>
</symbol>
<symbol id="iconTomatoClose" viewBox="0 0 24 24">
  <path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="m6 6 12 12M18 6 6 18"/>
</symbol>
<symbol id="iconTomatoSearch" viewBox="0 0 24 24">
  <g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="11" cy="11" r="6.5"/>
    <path d="m16 16 4.5 4.5"/>
  </g>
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

/**
 * 设置弹窗里的记录样式预览：结构与思源渲染的提示块一致，带 custom-tomato-record 标记，
 * 因此会直接套用 index.scss 里按 <html data-tomato-border/accent> 生效的记录样式。
 */
function buildStylePreview(): HTMLElement {
  const wrap = document.createElement('div')
  wrap.className = 'tm-style-preview'
  const callout = document.createElement('div')
  callout.className = 'callout'
  callout.setAttribute('data-type', 'NodeCallout')
  callout.setAttribute('data-subtype', 'TIP')
  callout.setAttribute('custom-tomato-record', '1')
  callout.innerHTML = `
    <div class="callout-info">
      <span class="callout-icon">🍅</span>
      <span class="callout-title"><span data-type="strong">${escapeHtml(t('settings.stylePreview.sampleTitle'))}</span></span>
    </div>
    <div class="callout-content">
      <div class="p"><div><span data-type="strong">${escapeHtml(t('settings.stylePreview.sampleTask'))}</span></div></div>
    </div>`
  wrap.appendChild(callout)
  return wrap
}

export default class PluginTomato extends Plugin {
  private notebookSelect: HTMLSelectElement | null = null
  private docPickBtn: HTMLButtonElement | null = null
  private docClearBtn: HTMLButtonElement | null = null
  private docMissing = false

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
    initTimerRuntime()
    // 先读取存储再构建设置界面，否则下拉框/按钮显示的是默认值
    await this.loadPluginData()
    this.setupSetting()
    // 旧版本写入的记录提示块没有样式标记，加载后补上
    void ensureRecordBlockTags()
  }

  onunload() {
    setSessionHandler(null)
    disposeTimerRuntime()
    unmountAll()
    flushAll()
    clearRecordStyle()
  }

  private handleSessionFinished = (rec: SessionRecord) => {
    const mode = settings.dailyWriteMode
    if (mode === 'auto') {
      void writeRecord(rec.id)
      return
    }
    if (mode === 'ask') this.promptDailyWrite(rec)
  }

  private promptDailyWrite(rec: SessionRecord) {
    const target = settings.recordTarget
    const docTitle = sanitizeInline(settings.recordDocTitle, 80) || t('settings.recordDoc.untitled')
    const taskHtml = rec.task ? `<b>${escapeHtml(rec.task)}</b> · ` : ''
    const range = escapeHtml(formatTimeRange(rec.startedAt, rec.finishedAt))
    const dur = escapeHtml(durationText(rec.durationSec))
    const recDay = dayKey(rec.finishedAt)
    const isToday = recDay === dayKey(Date.now())
    let dialogTitle = t('dialog.askTitle')
    let hint: string
    let confirmLabel = t('dialog.askConfirm')
    if (target === 'doc') {
      dialogTitle = t('dialog.askTitleDoc')
      hint = tf('dialog.askHintDoc', { title: docTitle })
      confirmLabel = t('dialog.askConfirmDoc')
    } else {
      hint = isToday ? t('dialog.askHint') : tf('dialog.askHintPast', { date: recDay })
    }
    const text = `${taskHtml}${range} · ${dur}<br>${escapeHtml(hint)}`
    confirm(
      dialogTitle,
      text,
      () => {
        void writeRecord(rec.id)
      },
      undefined,
      false,
      undefined,
      confirmLabel,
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

    const targetSelect = createSelect(
      [
        {
          value: 'daily',
          label: t('settings.recordTarget.daily'),
        },
        {
          value: 'doc',
          label: t('settings.recordTarget.doc'),
        },
      ],
      settings.recordTarget,
      (value) => {
        const target: RecordTarget = value === 'doc' ? 'doc' : 'daily'
        updateSettings({ recordTarget: target })
      },
    )
    this.setting.addItem({
      title: t('settings.recordTarget.title'),
      description: t('settings.recordTarget.description'),
      actionElement: targetSelect,
    })

    const docRow = document.createElement('div')
    docRow.className = 'tm-set-doc'
    const docPickBtn = document.createElement('button')
    docPickBtn.type = 'button'
    docPickBtn.className = 'b3-button b3-button--outline tm-set-doc__pick'
    const docClearBtn = document.createElement('button')
    docClearBtn.type = 'button'
    docClearBtn.className = 'b3-button b3-button--cancel tm-set-doc__clear'
    docClearBtn.textContent = t('settings.recordDoc.clear')
    docPickBtn.addEventListener('click', () => {
      openDocPicker((doc) => {
        this.docMissing = false
        updateSettings({
          recordDocId: doc.id,
          recordDocTitle: doc.title,
        })
        this.refreshDocButton()
      })
    })
    docClearBtn.addEventListener('click', () => {
      this.docMissing = false
      updateSettings({
        recordDocId: '',
        recordDocTitle: '',
      })
      this.refreshDocButton()
    })
    docRow.append(docPickBtn, docClearBtn)
    this.docPickBtn = docPickBtn
    this.docClearBtn = docClearBtn
    this.setting.addItem({
      title: t('settings.recordDoc.title'),
      description: t('settings.recordDoc.description'),
      actionElement: docRow,
    })
    this.refreshDocButton()
    if (settings.recordDocId) void this.syncRecordDocTitle()

    const borderSelect = createSelect(
      RECORD_BORDERS.map((value) => ({
        value,
        label: t(`settings.recordBorder.${value}`),
      })),
      settings.recordBorder,
      (value) => {
        const next: RecordBorder = RECORD_BORDERS.includes(value as RecordBorder)
          ? (value as RecordBorder)
          : DEFAULT_SETTINGS.recordBorder
        updateSettings({ recordBorder: next })
      },
    )
    this.setting.addItem({
      title: t('settings.recordBorder.title'),
      description: t('settings.recordBorder.description'),
      actionElement: borderSelect,
    })

    const accentSelect = createSelect(
      RECORD_ACCENTS.map((value) => ({
        value,
        label: t(`settings.recordAccent.${value}`),
      })),
      settings.recordAccent,
      (value) => {
        const next: RecordAccent = RECORD_ACCENTS.includes(value as RecordAccent)
          ? (value as RecordAccent)
          : DEFAULT_SETTINGS.recordAccent
        updateSettings({ recordAccent: next })
      },
    )
    this.setting.addItem({
      title: t('settings.recordAccent.title'),
      description: t('settings.recordAccent.description'),
      actionElement: accentSelect,
    })

    this.setting.addItem({
      title: t('settings.stylePreview.title'),
      description: t('settings.stylePreview.description'),
      // SiYuan 的 Setting：direction "row" 才是标题在上、控件独占一行（默认 column 为左右并排）
      direction: 'row',
      actionElement: buildStylePreview(),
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

  private refreshDocButton() {
    const btn = this.docPickBtn
    if (!btn) return
    const title = sanitizeInline(settings.recordDocTitle, 24) || t('settings.recordDoc.untitled')
    if (!settings.recordDocId) {
      btn.textContent = t('settings.recordDoc.pick')
      btn.title = t('settings.recordDoc.pick')
    } else if (this.docMissing) {
      btn.textContent = t('settings.recordDoc.missing')
      btn.title = t('settings.recordDoc.missing')
    } else {
      btn.textContent = tf('settings.recordDoc.picked', { title })
      btn.title = sanitizeInline(settings.recordDocTitle, 80) || t('settings.recordDoc.untitled')
    }
    if (this.docClearBtn) this.docClearBtn.style.display = settings.recordDocId ? '' : 'none'
  }

  /** 校准目标文档缓存标题；文档已被删除时在按钮上提示重新选择 */
  private async syncRecordDocTitle() {
    const docId = settings.recordDocId
    if (!docId) return
    let block: Block | undefined
    try {
      block = await getBlockByID(docId)
    } catch {
      block = undefined
    }
    if (settings.recordDocId !== docId) return
    if (!block || block.type !== 'd') {
      this.docMissing = true
      this.refreshDocButton()
      return
    }
    this.docMissing = false
    const title = sanitizeInline(block.content ?? '', 80)
    if (title && title !== settings.recordDocTitle) {
      updateSettings({ recordDocTitle: title })
    }
    this.refreshDocButton()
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
