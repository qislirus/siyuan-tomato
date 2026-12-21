<template>
  <section class="tm-history">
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
                  @click="insertRecordRef(rec)"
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
                  @click="openBlock(rec.recordBlockId)"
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
                  v-if="!rec.dailyWritten"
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
                    <use :xlink:href="rec.dailyError ? '#iconTomatoRetry' : '#iconTomatoNote'" />
                  </svg>
                  <span>{{ rec.dailyError ? t('history.retry') : t('history.writeDaily') }}</span>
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
            </div>
            <p
              v-if="rec.dailyError"
              class="tm-rec__error"
              :title="rec.dailyError"
            >
              {{ tf('toast.dailyWriteFailed', { msg: rec.dailyError }) }}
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
  ref,
} from 'vue'
import { clockNow } from '@/core/clock'
import {
  t,
  tf,
  toast,
} from '@/core/i18n'
import {
  focusSummary,
  records,
  removeRecord,
} from '@/core/records'
import { writeRecordToDaily } from '@/services/dailyNote'
import {
  insertRecordRef,
  openBlock,
} from '@/services/insert'
import {
  durationSuffix,
  durationText,
} from '@/services/recordText'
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

function writeTitle(rec: SessionRecord): string {
  if (rec.dailyError) return tf('toast.dailyWriteFailed', { msg: rec.dailyError })
  return t('history.writeDaily')
}

function isWriting(id: string): boolean {
  return writingIds.value.includes(id)
}

async function onWrite(id: string) {
  if (isWriting(id)) return
  writingIds.value = [...writingIds.value, id]
  try {
    await writeRecordToDaily(id)
  } finally {
    writingIds.value = writingIds.value.filter((item) => item !== id)
  }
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
