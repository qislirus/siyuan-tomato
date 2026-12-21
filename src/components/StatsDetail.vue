<template>
  <div class="tm-detail">
    <header class="tm-detail__head">
      <button
        type="button"
        class="tm-back"
        :title="t('statsDetail.back')"
        :aria-label="t('statsDetail.back')"
        @click="emit('back')"
      >
        <svg
          width="18"
          height="18"
          aria-hidden="true"
        >
          <use xlink:href="#iconTomatoBack" />
        </svg>
      </button>
      <h2 class="tm-detail__title">
        {{ t('statsDetail.title') }}
      </h2>
    </header>

    <section class="tm-card">
      <div class="tm-card__head">
        <h3 class="tm-card__title">
          {{ t('statsDetail.lifetime') }}
        </h3>
        <span
          v-if="lifetime.activeDays > 0"
          class="tm-card__meta"
        >{{ daysText }}</span>
      </div>
      <div class="tm-lifetime">
        <div class="tm-lifetime__cell">
          <div class="tm-lifetime__label">
            {{ t('statsDetail.countLabel') }}
          </div>
          <div class="tm-lifetime__value">
            <span class="tm-big">{{ lifetime.count }}</span>
          </div>
        </div>
        <div class="tm-lifetime__cell">
          <div class="tm-lifetime__label">
            {{ t('statsDetail.durationLabel') }}
          </div>
          <div class="tm-lifetime__value">
            <span
              v-for="(part, i) in totalParts"
              :key="i"
              class="tm-part"
            >
              <span class="tm-big">{{ part.num }}</span>
              <span class="tm-unit">{{ part.unit }}</span>
            </span>
          </div>
        </div>
        <div class="tm-lifetime__cell">
          <div class="tm-lifetime__label">
            {{ t('statsDetail.avgLabel') }}
          </div>
          <div class="tm-lifetime__value">
            <span class="tm-big">{{ avgMinutes }}</span>
            <span class="tm-unit">{{ t('unit.minute') }}</span>
          </div>
        </div>
      </div>
    </section>

    <section class="tm-card">
      <div class="tm-card__head">
        <h3 class="tm-card__title">
          {{ t('statsDetail.distribution') }}
        </h3>
      </div>
      <div
        class="tm-tabs"
        role="tablist"
        :aria-label="t('statsDetail.periodAria')"
      >
        <span
          class="tm-tabs__thumb"
          :style="tabThumbStyle"
          aria-hidden="true"
        />
        <button
          v-for="tab in TABS"
          :key="tab"
          type="button"
          role="tab"
          class="tm-tabs__btn"
          :class="{ 'is-active': periodTab === tab }"
          :aria-selected="periodTab === tab"
          @click="setTab(tab)"
        >
          {{ t(TAB_LABELS[tab]) }}
        </button>
      </div>

      <div
        v-if="periodTab !== 'custom'"
        class="tm-nav"
      >
        <button
          type="button"
          class="tm-nav__btn"
          :title="t('statsDetail.prev')"
          :aria-label="t('statsDetail.prev')"
          @click="shift(-1)"
        >
          <svg
            width="16"
            height="16"
            aria-hidden="true"
          >
            <use xlink:href="#iconTomatoChevronLeft" />
          </svg>
        </button>
        <span
          class="tm-nav__label"
          :title="periodLabel"
        >{{ periodLabel }}</span>
        <button
          type="button"
          class="tm-nav__btn"
          :disabled="!canNext"
          :title="t('statsDetail.next')"
          :aria-label="t('statsDetail.next')"
          @click="shift(1)"
        >
          <svg
            width="16"
            height="16"
            aria-hidden="true"
          >
            <use xlink:href="#iconTomatoChevronRight" />
          </svg>
        </button>
      </div>
      <div
        v-else
        class="tm-custom"
      >
        <input
          class="tm-date"
          type="date"
          :value="customStart"
          :max="todayKey"
          :aria-label="t('statsDetail.customStart')"
          @change="onCustomStart"
        >
        <span
          class="tm-custom__sep"
          aria-hidden="true"
        >–</span>
        <input
          class="tm-date"
          type="date"
          :value="customEnd"
          :max="todayKey"
          :aria-label="t('statsDetail.customEnd')"
          @change="onCustomEnd"
        >
      </div>

      <template v-if="distTotal.count > 0">
        <BarChart
          class="tm-dist__chart"
          :bars="distBars"
          :description="distAria"
        />
        <div class="tm-foot">
          {{ countText(distTotal.count) }} · {{ durationFullText(distTotal.sec) }}
        </div>
        <button
          type="button"
          class="tm-more"
          :aria-expanded="listOpen"
          @click="listOpen = !listOpen"
        >
          <span>{{ listOpen ? t('statsDetail.hideRecords') : t('statsDetail.viewRecords') }}</span>
          <svg
            class="tm-more__chev"
            :class="{ 'is-open': listOpen }"
            width="12"
            height="12"
            aria-hidden="true"
          >
            <use xlink:href="#iconTomatoChevronDown" />
          </svg>
        </button>
        <ul
          v-if="listOpen"
          class="tm-plist"
        >
          <li
            v-for="rec in periodRecords"
            :key="rec.id"
            class="tm-prec"
          >
            <div class="tm-prec__top">
              <span class="tm-prec__time">{{ timeText(rec) }}</span>
              <span class="tm-prec__dur">{{ durationLabel(rec) }}</span>
            </div>
            <div
              v-if="subText(rec)"
              class="tm-prec__sub"
              :title="subText(rec)"
            >
              {{ subText(rec) }}
            </div>
          </li>
        </ul>
      </template>
      <div
        v-else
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
          {{ t('statsDetail.noData') }}
        </p>
      </div>
    </section>

    <section class="tm-card">
      <div class="tm-card__head">
        <h3 class="tm-card__title">
          {{ t('statsDetail.slots') }}
        </h3>
      </div>
      <div class="tm-nav">
        <button
          type="button"
          class="tm-nav__btn"
          :title="t('statsDetail.prev')"
          :aria-label="t('statsDetail.prev')"
          @click="shiftMonth(-1)"
        >
          <svg
            width="16"
            height="16"
            aria-hidden="true"
          >
            <use xlink:href="#iconTomatoChevronLeft" />
          </svg>
        </button>
        <span
          class="tm-nav__label"
          :title="monthLabel"
        >{{ monthLabel }}</span>
        <button
          type="button"
          class="tm-nav__btn"
          :disabled="!canNextMonth"
          :title="t('statsDetail.next')"
          :aria-label="t('statsDetail.next')"
          @click="shiftMonth(1)"
        >
          <svg
            width="16"
            height="16"
            aria-hidden="true"
          >
            <use xlink:href="#iconTomatoChevronRight" />
          </svg>
        </button>
      </div>

      <template v-if="monthTotal.count > 0">
        <BarChart
          class="tm-slot__chart"
          :bars="monthBars"
          :description="monthAria"
        />
        <div class="tm-foot">
          {{ countText(monthTotal.count) }} · {{ durationFullText(monthTotal.sec) }}
        </div>
        <div
          v-if="monthPeak"
          class="tm-peak"
        >
          <span
            class="tm-peak__dot"
            aria-hidden="true"
          />
          <span class="tm-peak__label">{{ t('statsDetail.peak') }}</span>
          <span class="tm-peak__value">{{ monthPeak }}</span>
        </div>
      </template>
      <div
        v-else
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
          {{ t('statsDetail.noDataMonth') }}
        </p>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import type {
  ChartBar,
  SessionRecord,
} from '@/types/tomato'
import {
  computed,
  ref,
  watch,
} from 'vue'
import { clockNow } from '@/core/clock'
import {
  t,
  tf,
} from '@/core/i18n'
import { records } from '@/core/records'
import {
  argMax,
  customRange,
  dailySeries,
  dayRange,
  HOURS_PER_BUCKET,
  hourSeries,
  lifetimeStats,
  MAX_CUSTOM_DAYS,
  monthRange,
  periodTotals,
  rangeOf,
  recordsInRange,
  shiftAnchor,
  startOfMonth,
} from '@/core/stats'
import {
  durationSuffix,
  durationText,
} from '@/services/recordText'
import {
  avgDayMinutes,
  countText,
  durationFullText,
  durationParts,
  hourBucketLabel,
} from '@/services/statsText'
import {
  addDays,
  dayKey,
  formatDateLabel,
  formatMonthDay,
  formatMonthLabel,
  formatNumericMonthDay,
  formatTimeRange,
  parseDayKey,
  sanitizeInline,
  startOfDay,
  weekdayIndex,
} from '@/utils/format'
import BarChart from './BarChart.vue'

const emit = defineEmits<{ (e: 'back'): void }>()

type PeriodTab = 'day' | 'week' | 'month' | 'custom'

interface DailyPoint {
  key: string
  ts: number
  sec: number
}

const TABS: PeriodTab[] = ['day', 'week', 'month', 'custom']
const TAB_LABELS: Record<PeriodTab, string> = {
  day: 'statsDetail.periodDay',
  week: 'statsDetail.periodWeek',
  month: 'statsDetail.periodMonth',
  custom: 'statsDetail.periodCustom',
}
const WEEKDAY_KEYS = [
  'weekday.mon',
  'weekday.tue',
  'weekday.wed',
  'weekday.thu',
  'weekday.fri',
  'weekday.sat',
  'weekday.sun',
]
/** 自定义范围默认展示最近 14 天 */
const DEFAULT_CUSTOM_DAYS = 14
/** 月/自定义视图上稀疏刻度的大致位置（每 5 列一个，外加末尾） */
const MARK_TICKS = [0, 4, 9, 14, 19, 24]

const todayStart = computed(() => startOfDay(clockNow.value))
const todayKey = computed(() => dayKey(clockNow.value))
const currentYear = computed(() => new Date(clockNow.value).getFullYear())

const initialToday = startOfDay(clockNow.value)
const periodTab = ref<PeriodTab>('day')
const anchor = ref(initialToday)
const customStart = ref(dayKey(addDays(initialToday, -(DEFAULT_CUSTOM_DAYS - 1))))
const customEnd = ref(dayKey(initialToday))
const listOpen = ref(false)

const range = computed(() => {
  if (periodTab.value === 'custom') {
    return customRange(customStart.value, customEnd.value) ?? dayRange(clockNow.value)
  }
  return rangeOf(periodTab.value, anchor.value)
})

watch([periodTab, anchor, customStart, customEnd], () => {
  listOpen.value = false
})

const tabThumbStyle = computed(() => ({
  transform: `translateX(${TABS.indexOf(periodTab.value) * 100}%)`,
}))

const canNext = computed(() => {
  const tab = periodTab.value
  if (tab === 'custom') return false
  return rangeOf(tab, shiftAnchor(anchor.value, tab, 1)).start <= todayStart.value
})

function setTab(tab: PeriodTab) {
  if (periodTab.value === tab) return
  periodTab.value = tab
  if (tab !== 'custom' && rangeOf(tab, anchor.value).start > todayStart.value) {
    anchor.value = todayStart.value
  }
}

function shift(dir: 1 | -1) {
  const tab = periodTab.value
  if (tab === 'custom') return
  if (dir > 0 && !canNext.value) return
  anchor.value = shiftAnchor(anchor.value, tab, dir)
}

const periodLabel = computed(() => {
  const tab = periodTab.value
  const r = range.value
  const withYear = new Date(r.start).getFullYear() !== currentYear.value
  if (tab === 'day') return formatDateLabel(r.start, withYear)
  if (tab === 'week') {
    const last = addDays(r.end, -1)
    return `${formatDateLabel(r.start, withYear)} – ${formatDateLabel(last, false)}`
  }
  if (tab === 'month') return formatMonthLabel(r.start)
  return ''
})

/** 把日期输入框的值收进约束：不晚于今天、起点不晚于终点、最多 31 天 */
function updateCustom(raw: string, which: 'start' | 'end') {
  const today = todayStart.value
  const currentStart = parseDayKey(customStart.value)?.getTime() ?? today
  const currentEnd = parseDayKey(customEnd.value)?.getTime() ?? today
  const picked = parseDayKey(raw)?.getTime() ?? (which === 'start' ? currentStart : currentEnd)
  const point = Math.min(picked, today)
  let s: number
  let e: number
  if (which === 'start') {
    s = point
    e = Math.min(currentEnd, today)
    if (e < s) e = s
  } else {
    e = point
    s = Math.min(currentStart, today)
    if (s > e) s = e
  }
  if (e > addDays(s, MAX_CUSTOM_DAYS - 1)) s = addDays(e, -(MAX_CUSTOM_DAYS - 1))
  customStart.value = dayKey(s)
  customEnd.value = dayKey(e)
}

function onCustomStart(ev: Event) {
  const input = ev.target as HTMLInputElement
  updateCustom(input.value, 'start')
  input.value = customStart.value
}

function onCustomEnd(ev: Event) {
  const input = ev.target as HTMLInputElement
  updateCustom(input.value, 'end')
  input.value = customEnd.value
}

const distTotal = computed(() => periodTotals(records.value, range.value))
const periodRecords = computed(() => recordsInRange(records.value, range.value))

function hourBars(series: number[]): ChartBar[] {
  const peak = argMax(series)
  return series.map((sec, i) => ({
    key: `h${i}`,
    label: i % 3 === 0 ? String(i * HOURS_PER_BUCKET) : '',
    sec,
    title: `${hourBucketLabel(i)} · ${durationText(sec)}`,
    highlight: sec > 0 && i === peak,
  }))
}

/** 按月/自定义的天数挑出要显示刻度的列 */
function pickDayTicks(count: number, numeric: boolean): Set<number> {
  const ticks = new Set<number>()
  if (count <= (numeric ? 10 : 8)) {
    for (let i = 0; i < count; i += 1) ticks.add(i)
    return ticks
  }
  let lastMark = 0
  for (const i of MARK_TICKS) {
    if (i < count) {
      ticks.add(i)
      lastMark = i
    }
  }
  const last = count - 1
  if (last - lastMark >= 3) ticks.add(last)
  return ticks
}

function buildDailyBars(
  points: DailyPoint[],
  ticks: Set<number>,
  labelFor: (point: DailyPoint) => string,
): ChartBar[] {
  let peak = -1
  let peakSec = 0
  points.forEach((point, i) => {
    if (point.sec > peakSec) {
      peakSec = point.sec
      peak = i
    }
  })
  const todayIdx = points.findIndex((point) => point.key === todayKey.value)
  const hiIdx = todayIdx >= 0 ? todayIdx : peak
  return points.map((point, i) => ({
    key: point.key,
    label: ticks.has(i) ? labelFor(point) : '',
    sec: point.sec,
    title: `${formatMonthDay(point.ts)} · ${durationText(point.sec)}`,
    highlight: point.sec > 0 && i === hiIdx,
    labelHi: i === todayIdx,
  }))
}

const distBars = computed<ChartBar[]>(() => {
  const tab = periodTab.value
  const r = range.value
  if (tab === 'day') return hourBars(hourSeries(records.value, r))
  const points = dailySeries(records.value, r)
  if (tab === 'week') {
    const ticks = new Set(points.map((_, i) => i))
    return buildDailyBars(points, ticks, (point) => t(WEEKDAY_KEYS[weekdayIndex(point.ts)] || 'weekday.mon'))
  }
  const ticks = pickDayTicks(points.length, tab === 'month')
  if (tab === 'month') {
    return buildDailyBars(points, ticks, (point) => String(new Date(point.ts).getDate()))
  }
  return buildDailyBars(points, ticks, (point) => formatNumericMonthDay(point.ts))
})

function barsAria(bars: ChartBar[], emptyText: string): string {
  const parts = bars
    .filter((bar) => bar.sec > 0)
    .map((bar) => bar.title)
  return parts.length > 0 ? parts.join(', ') : emptyText
}

const distAria = computed(() => barsAria(distBars.value, t('statsDetail.noData')))

const lifetime = computed(() => lifetimeStats(records.value))
const totalParts = computed(() => durationParts(lifetime.value.totalSec))
const avgMinutes = computed(() => avgDayMinutes(lifetime.value.avgPerActiveDaySec))
const daysText = computed(() => lifetime.value.activeDays === 1
  ? t('statsDetail.daysCountOne')
  : tf('statsDetail.daysCount', { n: lifetime.value.activeDays }))

const monthAnchor = ref(startOfMonth(clockNow.value))
const monthView = computed(() => monthRange(monthAnchor.value))
const monthSeries = computed(() => hourSeries(records.value, monthView.value))
const monthTotal = computed(() => periodTotals(records.value, monthView.value))
const monthBars = computed<ChartBar[]>(() => hourBars(monthSeries.value))
const monthLabel = computed(() => formatMonthLabel(monthView.value.start))
const canNextMonth = computed(() => monthRange(shiftAnchor(monthAnchor.value, 'month', 1)).start <= todayStart.value)
const monthAria = computed(() => barsAria(monthBars.value, t('statsDetail.noDataMonth')))
const monthPeak = computed(() => {
  const index = argMax(monthSeries.value)
  if (index < 0) return ''
  return `${hourBucketLabel(index)} · ${durationText(monthSeries.value[index])}`
})

function shiftMonth(dir: 1 | -1) {
  if (dir > 0 && !canNextMonth.value) return
  monthAnchor.value = shiftAnchor(monthAnchor.value, 'month', dir)
}

function timeText(rec: SessionRecord): string {
  const span = formatTimeRange(rec.startedAt, rec.finishedAt)
  if (periodTab.value === 'day') return span
  return `${formatMonthDay(rec.finishedAt)} ${span}`
}

function durationLabel(rec: SessionRecord): string {
  return `${durationText(rec.durationSec)}${durationSuffix(rec)}`
}

function subText(rec: SessionRecord): string {
  const parts: string[] = []
  const task = sanitizeInline(rec.task, 40)
  if (task) parts.push(task)
  const doc = sanitizeInline(rec.docTitle, 28)
  if (doc) parts.push(doc)
  return parts.join(' · ')
}
</script>

<style scoped lang="scss">
.tm-detail {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.tm-detail__head {
  display: flex;
  align-items: center;
  gap: 4px;
  min-height: 34px;
  margin: -2px 0 0 -8px;
}

.tm-back {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  padding: 0;
  border: 0;
  border-radius: 9px;
  background: transparent;
  color: var(--tm-muted);
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.tm-back:hover {
  background: var(--tm-hover);
  color: var(--b3-theme-on-background);
}

.tm-back:focus-visible {
  outline: 2px solid var(--tm-accent);
  outline-offset: 1px;
}

.tm-back svg {
  display: block;
}

.tm-detail__title {
  margin: 0;
  font-size: 15px;
  line-height: 20px;
  font-weight: 600;
  letter-spacing: 0.01em;
  color: var(--b3-theme-on-background);
}

.tm-card {
  padding: 12px 14px 14px;
  border-radius: 10px;
  background: var(--tm-panel);
}

.tm-card__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.tm-card__title {
  margin: 0;
  font-size: 13px;
  line-height: 18px;
  font-weight: 600;
  color: var(--b3-theme-on-background);
}

.tm-card__meta {
  flex: none;
  font-size: 12px;
  line-height: 16px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  color: var(--tm-muted);
}

.tm-lifetime {
  display: grid;
  grid-template-columns: 0.8fr 1.5fr 0.9fr;
  gap: 8px;
  margin-top: 10px;
}

.tm-lifetime__cell {
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.tm-lifetime__label {
  font-size: 11px;
  line-height: 15px;
  color: var(--tm-muted);
}

.tm-lifetime__value {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: center;
  gap: 0 5px;
  margin-top: 3px;
  white-space: nowrap;
}

.tm-part {
  display: inline-flex;
  align-items: baseline;
  gap: 2px;
}

.tm-big {
  font-size: 19px;
  line-height: 24px;
  font-weight: 600;
  letter-spacing: -0.01em;
  font-variant-numeric: tabular-nums;
  color: var(--b3-theme-on-background);
}

.tm-unit {
  font-size: 11px;
  line-height: 15px;
  color: var(--tm-muted);
}

.tm-tabs {
  position: relative;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  height: 30px;
  padding: 3px;
  margin-top: 10px;
  border-radius: 8px;
  background: var(--tm-ctrl);
}

.tm-tabs__thumb {
  position: absolute;
  top: 3px;
  left: 3px;
  width: calc((100% - 6px) / 4);
  height: calc(100% - 6px);
  border-radius: 6px;
  background: var(--tm-seg-thumb);
  box-shadow: var(--tm-seg-thumb-shadow);
  pointer-events: none;
  transition: transform 0.22s cubic-bezier(0.2, 0.7, 0.2, 1);
}

.tm-tabs__btn {
  position: relative;
  z-index: 1;
  height: 100%;
  padding: 0 4px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  font-size: 12px;
  line-height: 1;
  font-weight: 500;
  white-space: nowrap;
  color: var(--tm-muted);
  cursor: pointer;
  transition: color 0.15s ease;
}

.tm-tabs__btn:hover {
  color: var(--b3-theme-on-background);
}

.tm-tabs__btn.is-active {
  color: var(--b3-theme-on-background);
  font-weight: 600;
}

.tm-tabs__btn:focus-visible {
  outline: 2px solid var(--tm-accent);
  outline-offset: 1px;
}

.tm-nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  margin-top: 8px;
}

.tm-nav__btn {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--tm-muted);
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.tm-nav__btn:hover:not(:disabled) {
  background: var(--tm-hover);
  color: var(--b3-theme-on-background);
}

.tm-nav__btn:disabled {
  opacity: 0.35;
  cursor: default;
}

.tm-nav__btn:focus-visible {
  outline: 2px solid var(--tm-accent);
  outline-offset: 1px;
}

.tm-nav__btn svg {
  display: block;
}

.tm-nav__label {
  flex: 1 1 auto;
  min-width: 0;
  text-align: center;
  font-size: 13px;
  line-height: 18px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--b3-theme-on-background);
}

.tm-custom {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
}

.tm-date {
  flex: 1 1 0;
  min-width: 0;
  height: 28px;
  padding: 0 6px;
  border: 1px solid var(--tm-line);
  border-radius: 7px;
  background: var(--tm-ctrl);
  color: var(--b3-theme-on-background);
  font-family: inherit;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

.tm-date:focus-visible {
  outline: 2px solid var(--tm-accent);
  outline-offset: 0;
}

.tm-custom__sep {
  flex: none;
  font-size: 12px;
  color: var(--tm-muted);
}

.tm-dist__chart,
.tm-slot__chart {
  margin-top: 14px;
}

.tm-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 18px 8px 6px;
  text-align: center;
  color: var(--tm-muted);
}

.tm-empty__icon {
  display: block;
  opacity: 0.4;
}

.tm-empty__text {
  margin: 0;
  max-width: 220px;
  font-size: 12px;
  line-height: 18px;
}

.tm-foot {
  margin-top: 12px;
  font-size: 12px;
  line-height: 16px;
  font-variant-numeric: tabular-nums;
  color: var(--tm-muted);
}

.tm-more {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  width: 100%;
  height: 32px;
  margin-top: 8px;
  padding: 0;
  border: 0;
  border-radius: 8px;
  background: var(--tm-ctrl);
  font-family: inherit;
  font-size: 12px;
  line-height: 1;
  font-weight: 500;
  color: var(--b3-theme-on-background);
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.tm-more:hover {
  background: var(--tm-ctrl-hover);
}

.tm-more:focus-visible {
  outline: 2px solid var(--tm-accent);
  outline-offset: 1px;
}

.tm-more__chev {
  display: block;
  color: var(--tm-muted);
  transition: transform 0.2s ease;
}

.tm-more__chev.is-open {
  transform: rotate(180deg);
}

.tm-plist {
  max-height: 248px;
  margin: 8px 0 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
  border-top: 1px solid var(--tm-line);
  scrollbar-width: thin;
}

.tm-prec {
  padding: 8px 0 7px;
}

.tm-prec + .tm-prec {
  border-top: 1px solid var(--tm-line);
}

.tm-prec__top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.tm-prec__time {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  line-height: 18px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: var(--b3-theme-on-background);
}

.tm-prec__dur {
  flex: none;
  font-size: 12px;
  line-height: 16px;
  font-variant-numeric: tabular-nums;
  text-align: right;
  white-space: nowrap;
  color: var(--tm-muted);
}

.tm-prec__sub {
  margin-top: 2px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  line-height: 16px;
  color: var(--tm-muted);
}

.tm-peak {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
  font-size: 12px;
  line-height: 16px;
}

.tm-peak__dot {
  flex: none;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--tm-accent);
}

.tm-peak__label {
  flex: none;
  color: var(--tm-muted);
}

.tm-peak__value {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: var(--b3-theme-on-background);
}
</style>
