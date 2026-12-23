<template>
  <section
    ref="rootEl"
    class="tm-history"
  >
    <h3 class="tm-section-title">
      {{ t('history.title') }}
    </h3>
    <div
      v-if="records.length === 0"
      class="tm-empty"
    >
      <svg
        class="tm-empty__icon"
        width="28"
        height="28"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <use xlink:href="#iconTomato" />
      </svg>
      <p class="tm-empty__text">
        {{ t('history.empty') }}
      </p>
    </div>
    <template v-else>
      <div
        v-for="bucket in buckets"
        :key="bucket.key"
        class="tm-day"
      >
        <div class="tm-day__head">
          <span class="tm-day__title">{{ dayLabel(bucket.key) }}</span>
          <span class="tm-day__total">{{ durationText(bucket.totalSec) }}</span>
        </div>
        <ul class="tm-list">
          <li
            v-for="rec in bucket.records"
            :key="rec.id"
            class="tm-rec"
          >
            <div class="tm-rec__top">
              <span class="tm-rec__time">{{ formatTimeRange(rec.startedAt, rec.finishedAt) }}</span>
              <span class="tm-rec__dur">{{ durationLabel(rec) }}</span>
            </div>
            <div class="tm-rec__bottom">
              <div
                v-if="editingId === rec.id"
                class="tm-rec__edit"
              >
                <input
                  v-model="editValue"
                  type="text"
                  class="tm-rec__edit-input"
                  maxlength="80"
                  :placeholder="t('task.placeholder')"
                  :aria-label="t('history.edit')"
                  autocomplete="off"
                  @keydown.enter.prevent="saveEdit(rec)"
                  @keydown.esc.prevent="cancelEdit"
                >
                <button
                  type="button"
                  class="tm-act tm-act--save"
                  :disabled="editSaving"
                  :title="t('history.editSave')"
                  :aria-label="t('history.editSave')"
                  @click="saveEdit(rec)"
                >
                  <svg
                    width="15"
                    height="15"
                    aria-hidden="true"
                  >
                    <use xlink:href="#iconTomatoCheck" />
                  </svg>
                </button>
                <button
                  type="button"
                  class="tm-act"
                  :disabled="editSaving"
                  :title="t('history.editCancel')"
                  :aria-label="t('history.editCancel')"
                  @click="cancelEdit"
                >
                  <svg
                    width="15"
                    height="15"
                    aria-hidden="true"
                  >
                    <use xlink:href="#iconTomatoClose" />
                  </svg>
                </button>
              </div>
              <template v-else>
                <div class="tm-rec__info">
                  <span
                    v-if="rec.task"
                    class="tm-rec__task"
                    :title="rec.task"
                  >{{ rec.task }}</span>
                  <button
                    v-if="rec.docId"
                    type="button"
                    class="tm-rec__doc"
                    :title="docTitle(rec)"
                    :aria-label="docTitle(rec)"
                    @click="openBlock(rec.docId)"
                  >
                    <svg
                      class="tm-icon"
                      width="12"
                      height="12"
                      aria-hidden="true"
                    >
                      <use xlink:href="#iconTomatoDoc" />
                    </svg>
                    <span class="tm-rec__docname">{{ docName(rec) }}</span>
                  </button>
                </div>
                <div class="tm-rec__actions">
                  <button
                    v-if="rec.recordBlockId"
                    type="button"
                    class="tm-act"
                    :title="t('history.insert')"
                    :aria-label="t('history.insert')"
                    @click="handleInsert(rec)"
                  >
                    <svg
                      width="15"
                      height="15"
                      aria-hidden="true"
                    >
                      <use xlink:href="#iconTomatoInsert" />
                    </svg>
                  </button>
                  <button
                    v-if="rec.dailyWritten && rec.recordBlockId"
                    type="button"
                    class="tm-act"
                    :title="t('history.openRecord')"
                    :aria-label="t('history.openRecord')"
                    @click="handleOpenRecord(rec)"
                  >
                    <svg
                      width="15"
                      height="15"
                      aria-hidden="true"
                    >
                      <use xlink:href="#iconTomatoOpen" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    class="tm-act"
                    :title="t('history.edit')"
                    :aria-label="t('history.edit')"
                    @click="startEdit(rec)"
                  >
                    <svg
                      width="15"
                      height="15"
                      aria-hidden="true"
                    >
                      <use xlink:href="#iconTomatoEdit" />
                    </svg>
                  </button>
                  <button
                    v-if="needsWrite(rec)"
                    type="button"
                    class="tm-write"
                    :class="{ 'is-error': !!rec.dailyError }"
                    :disabled="isWriting(rec.id)"
                    :title="writeTitle(rec)"
                    @click="onWrite(rec.id)"
                  >
                    <svg
                      class="tm-icon"
                      width="13"
                      height="13"
                      aria-hidden="true"
                    >
                      <use :xlink:href="writeIcon(rec)" />
                    </svg>
                    <span>{{ writeLabel(rec) }}</span>
                  </button>
                  <button
                    type="button"
                    class="tm-act tm-act--danger"
                    :title="t('history.delete')"
                    :aria-label="t('history.delete')"
                    @click="onDelete(rec)"
                  >
                    <svg
                      width="15"
                      height="15"
                      aria-hidden="true"
                    >
                      <use xlink:href="#iconTomatoTrash" />
                    </svg>
                  </button>
                </div>
              </template>
            </div>
            <p
              v-if="rec.dailyError"
              class="tm-rec__error"
              :title="rec.dailyError"
            >
              {{ tf('toast.writeFailed', { msg: rec.dailyError }) }}
            </p>
          </li>
        </ul>
      </div>
      <button
        v-if="hasMore"
        type="button"
        class="tm-more"
        @click="showMore"
      >
        {{ t('history.loadMore') }}
      </button>
    </template>
  </section>
</template>

<script setup lang="ts">
import type { SessionRecord } from '@/types/tomato'
import { confirm } from 'siyuan'
import {
  computed,
  nextTick,
  ref,
} from 'vue'
import { updateBlockRaw } from '@/api'
import { clockNow } from '@/core/clock'
import {
  t,
  tf,
  toast,
} from '@/core/i18n'
import {
  focusSummary,
  needsWrite,
  records,
  removeRecord,
  updateRecord,
} from '@/core/records'
import { settings } from '@/core/settings'
import {
  insertRecordRef,
  openBlock,
} from '@/services/insert'
import {
  recordBlockExists,
  tagRecordBlock,
} from '@/services/recordBlock'
import {
  buildRecordLabel,
  buildRecordLine,
  durationSuffix,
  durationText,
} from '@/services/recordText'
import { writeRecord } from '@/services/recordWrite'
import {
  addDays,
  dayKey,
  escapeHtml,
  formatDateLabel,
  formatTimeRange,
  parseDayKey,
  sanitizeInline,
  startOfDay,
} from '@/utils/format'

const PAGE = 50

interface HistoryBucket {
  key: string
  totalSec: number
  records: SessionRecord[]
}

const limit = ref(PAGE)
const writingIds = ref<string[]>([])
const rootEl = ref<HTMLElement | null>(null)
const editingId = ref('')
const editValue = ref('')
const editSaving = ref(false)

const todayKey = computed(() => dayKey(clockNow.value))
const yesterdayKey = computed(() => dayKey(addDays(startOfDay(clockNow.value), -1)))
const currentYear = computed(() => new Date(clockNow.value).getFullYear())

const dayTotals = computed(() => {
  const map = new Map<string, number>()
  for (const bucket of focusSummary.value.byDay) {
    map.set(bucket.key, bucket.totalSec)
  }
  return map
})

/** 最新在前；只取最近 limit 条渲染，统计始终基于全量记录 */
const visibleRecords = computed(() => records.value.slice(-limit.value).reverse())

const buckets = computed<HistoryBucket[]>(() => {
  const out: HistoryBucket[] = []
  for (const rec of visibleRecords.value) {
    const key = dayKey(rec.finishedAt)
    let bucket = out[out.length - 1]
    if (!bucket || bucket.key !== key) {
      bucket = {
        key,
        totalSec: dayTotals.value.get(key) ?? 0,
        records: [],
      }
      out.push(bucket)
    }
    bucket.records.push(rec)
  }
  return out
})

const hasMore = computed(() => records.value.length > limit.value)

function showMore() {
  limit.value += PAGE
}

function dayLabel(key: string): string {
  if (key === todayKey.value) return t('history.today')
  if (key === yesterdayKey.value) return t('history.yesterday')
  const date = parseDayKey(key)
  if (!date) return key
  return formatDateLabel(date.getTime(), date.getFullYear() !== currentYear.value)
}

function durationLabel(rec: SessionRecord): string {
  return `${durationText(rec.durationSec)}${durationSuffix(rec)}`
}

function docName(rec: SessionRecord): string {
  return sanitizeInline(rec.docTitle, 24) || t('doc.open')
}

function docTitle(rec: SessionRecord): string {
  const title = sanitizeInline(rec.docTitle, 80)
  return title ? tf('doc.openNamed', { title }) : t('doc.open')
}

function writeLabel(rec: SessionRecord): string {
  if (settings.recordTarget === 'doc') return rec.dailyError ? t('history.retryDoc') : t('history.writeDoc')
  return rec.dailyError ? t('history.retry') : t('history.writeDaily')
}

function writeIcon(rec: SessionRecord): string {
  if (rec.dailyError) return '#iconTomatoRetry'
  return '#iconTomatoNote'
}

function writeTitle(rec: SessionRecord): string {
  if (rec.dailyError) return tf('toast.writeFailed', { msg: rec.dailyError })
  return writeLabel(rec)
}

function isWriting(id: string): boolean {
  return writingIds.value.includes(id)
}

async function onWrite(id: string) {
  if (isWriting(id)) return
  writingIds.value = [...writingIds.value, id]
  try {
    await writeRecord(id)
  } finally {
    writingIds.value = writingIds.value.filter((item) => item !== id)
  }
}

/**
 * 记录块还在吗？已被删除时（例如用户手动删掉了文档里的记录）把记录重置为「未写入」，
 * 「写入」按钮会重新出现，可重新写入一份；查询失败时不拦截原操作。
 */
async function ensureRecordAlive(rec: SessionRecord): Promise<boolean> {
  const id = rec.recordBlockId
  if (!id) return false
  const exists = await recordBlockExists(id)
  if (exists !== false) return true
  updateRecord(rec.id, {
    recordBlockId: '',
    dailyWritten: false,
  })
  toast(t('toast.recordBlockMissing'), 'info', 3500)
  return false
}

async function handleInsert(rec: SessionRecord) {
  if (await ensureRecordAlive(rec)) insertRecordRef(rec)
}

async function handleOpenRecord(rec: SessionRecord) {
  if (await ensureRecordAlive(rec)) openBlock(rec.recordBlockId)
}

function startEdit(rec: SessionRecord) {
  if (editSaving.value) return
  editingId.value = rec.id
  editValue.value = rec.task
  void nextTick(() => {
    const input = rootEl.value?.querySelector<HTMLInputElement>('.tm-rec__edit-input')
    input?.focus()
    input?.select()
  })
}

function cancelEdit() {
  if (editSaving.value) return
  editingId.value = ''
  editValue.value = ''
}

async function saveEdit(rec: SessionRecord) {
  if (editingId.value !== rec.id || editSaving.value) return
  const task = sanitizeInline(editValue.value, 80)
  editingId.value = ''
  editValue.value = ''
  const label = buildRecordLabel({
    ...rec,
    task,
  })
  if (task === rec.task && label === rec.label) return
  // 先落本地存储，离线也能保留新标题
  updateRecord(rec.id, {
    task,
    label,
  })
  if (!rec.recordBlockId) {
    toast(t('toast.titleUpdated'), 'info', 2000)
    return
  }
  editSaving.value = true
  try {
    const updated: SessionRecord = {
      ...rec,
      task,
      label,
    }
    const bodyRes = await updateBlockRaw('markdown', buildRecordLine(updated), rec.recordBlockId)
    if (!bodyRes || bodyRes.code !== 0) {
      await handleSyncFailure(rec, sanitizeInline(bodyRes?.msg || 'updateBlock', 120))
      return
    }
    // updateBlock 会清空自定义块属性，重新打上样式标记
    await tagRecordBlock(rec.recordBlockId)
    toast(t('toast.titleUpdatedSynced'), 'info', 2000)
  } catch (err) {
    const raw = err instanceof Error ? err.message : String(err)
    await handleSyncFailure(rec, sanitizeInline(raw, 120) || 'updateBlock')
  } finally {
    editSaving.value = false
  }
}

/** 同步文档失败：记录块已不存在时重置写入状态，否则提示失败原因 */
async function handleSyncFailure(rec: SessionRecord, msg: string) {
  const exists = await recordBlockExists(rec.recordBlockId)
  if (exists === false) {
    updateRecord(rec.id, {
      recordBlockId: '',
      dailyWritten: false,
    })
    toast(t('toast.recordBlockMissing'), 'info', 3500)
    return
  }
  toast(tf('toast.docSyncFailed', { msg }), 'error', 3500)
}

function onDelete(rec: SessionRecord) {
  const taskHtml = rec.task ? `<b>${escapeHtml(rec.task)}</b> · ` : ''
  const meta = `${escapeHtml(formatTimeRange(rec.startedAt, rec.finishedAt))} · ${escapeHtml(durationText(rec.durationSec))}`
  const text = `${taskHtml}${meta}<br>${escapeHtml(t('dialog.deleteHint'))}`
  confirm(
    t('dialog.deleteTitle'),
    text,
    () => {
      if (removeRecord(rec.id)) toast(t('toast.recordDeleted'), 'info', 2000)
    },
    undefined,
    true,
    undefined,
    t('dialog.deleteConfirm'),
  )
}
</script>

<style scoped lang="scss">
.tm-history {
  margin-top: 20px;
}

.tm-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 18px 12px 6px;
  text-align: center;
  color: var(--tm-muted);
}

.tm-empty__icon {
  display: block;
  color: var(--tm-muted);
  opacity: 0.5;
}

.tm-empty__text {
  margin: 0;
  max-width: 220px;
  font-size: 13px;
  line-height: 20px;
}

.tm-day + .tm-day {
  margin-top: 14px;
}

.tm-day__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  padding: 0 2px;
  margin-bottom: 2px;
}

.tm-day__title {
  font-size: 13px;
  line-height: 20px;
  font-weight: 600;
  color: var(--b3-theme-on-background);
}

.tm-day__total {
  font-size: 12px;
  line-height: 16px;
  font-variant-numeric: tabular-nums;
  color: var(--tm-muted);
}

.tm-list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.tm-rec {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 7px 8px;
  margin: 0 -8px;
  border-radius: 8px;
  transition: background-color 0.15s ease;
}

.tm-rec:hover {
  background: var(--tm-hover);
}

.tm-rec__top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.tm-rec__time {
  font-size: 13px;
  line-height: 18px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: var(--b3-theme-on-background);
}

.tm-rec__dur {
  font-size: 12px;
  line-height: 16px;
  font-variant-numeric: tabular-nums;
  text-align: right;
  color: var(--tm-muted);
}

.tm-rec__bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 22px;
}

.tm-rec__edit {
  display: flex;
  align-items: center;
  gap: 2px;
  flex: 1 1 auto;
  min-width: 0;
}

.tm-rec__edit-input {
  flex: 1 1 auto;
  min-width: 0;
  height: 26px;
  padding: 0 8px;
  border: 1px solid var(--tm-line);
  border-radius: 6px;
  outline: none;
  background: var(--tm-ctrl);
  font-family: inherit;
  font-size: 13px;
  line-height: 24px;
  color: var(--b3-theme-on-background);
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.tm-rec__edit-input::placeholder {
  color: var(--tm-faint);
}

.tm-rec__edit-input:focus {
  border-color: var(--tm-accent);
  background: var(--b3-theme-background);
}

.tm-rec__info {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 8px;
  flex: 1 1 auto;
  min-width: 0;
}

.tm-rec__task {
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  line-height: 18px;
  color: var(--b3-theme-on-background);
}

.tm-rec__doc {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  max-width: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  font-family: inherit;
  font-size: 12px;
  line-height: 16px;
  color: var(--tm-muted);
  cursor: pointer;
  transition: color 0.15s ease;
}

.tm-rec__doc:hover {
  color: var(--tm-accent-text);
}

.tm-rec__doc:focus-visible {
  outline: 2px solid var(--tm-accent);
  outline-offset: 2px;
  border-radius: 4px;
}

.tm-rec__docname {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tm-icon {
  flex: none;
  display: block;
}

.tm-rec__actions {
  display: flex;
  align-items: center;
  gap: 2px;
  flex: none;
}

.tm-act {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  padding: 0;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--tm-muted);
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.tm-act:hover {
  background: var(--tm-ctrl);
  color: var(--b3-theme-on-background);
}

.tm-act--danger:hover {
  background: var(--tm-ctrl);
  color: var(--b3-theme-error);
}

.tm-act--save {
  color: var(--tm-accent-text);
}

.tm-act--save:hover {
  background: var(--tm-accent-soft);
  color: var(--tm-accent-text);
}

.tm-act:disabled {
  opacity: 0.5;
  cursor: default;
  pointer-events: none;
}

.tm-act:focus-visible {
  outline: 2px solid var(--tm-accent);
  outline-offset: 1px;
}

.tm-act svg {
  display: block;
}

.tm-write {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 26px;
  padding: 0 8px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  font-family: inherit;
  font-size: 12px;
  line-height: 1;
  font-weight: 500;
  white-space: nowrap;
  color: var(--tm-accent-text);
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.tm-write:hover {
  background: var(--tm-accent-soft);
}

.tm-write:disabled {
  opacity: 0.55;
  cursor: default;
}

.tm-write.is-error {
  color: var(--b3-theme-error);
}

.tm-write.is-error:hover {
  background: var(--tm-ctrl);
}

.tm-write:focus-visible {
  outline: 2px solid var(--tm-accent);
  outline-offset: 1px;
}

.tm-rec__error {
  margin: 0;
  font-size: 12px;
  line-height: 16px;
  color: var(--b3-theme-error);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tm-more {
  display: block;
  width: 100%;
  height: 32px;
  margin-top: 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  color: var(--tm-muted);
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.tm-more:hover {
  background: var(--tm-hover);
  color: var(--b3-theme-on-background);
}

.tm-more:focus-visible {
  outline: 2px solid var(--tm-accent);
  outline-offset: 1px;
}
</style>
