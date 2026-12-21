<template>
  <section class="tm-chart">
    <div class="tm-chart__head">
      <h3 class="tm-section-title">
        {{ t('chart.title') }}
      </h3>
      <button
        type="button"
        class="tm-chart__link"
        @click="emit('detail')"
      >
        <span>{{ t('statsDetail.entry') }}</span>
        <svg
          width="12"
          height="12"
          aria-hidden="true"
        >
          <use xlink:href="#iconTomatoChevronRight" />
        </svg>
      </button>
    </div>
    <div
      class="tm-chart__bars"
      role="img"
      :aria-label="ariaLabel"
    >
      <div
        v-for="bar in bars"
        :key="bar.key"
        class="tm-bar"
        :class="{
          'is-today': bar.isToday, 'is-empty': bar.sec <= 0,
        }"
        aria-hidden="true"
        :title="barTitle(bar)"
      >
        <div class="tm-bar__track">
          <div
            class="tm-bar__fill"
            :style="{ height: barHeight(bar.sec) }"
          />
        </div>
        <div class="tm-bar__label">
          {{ t(WEEKDAY_KEYS[bar.weekday] || 'weekday.mon') }}
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { WeekBar } from '@/types/tomato'
import { computed } from 'vue'
import {
  t,
  tf,
} from '@/core/i18n'
import { focusSummary } from '@/core/records'
import { durationText } from '@/services/recordText'
import {
  formatMonthDay,
  parseDayKey,
} from '@/utils/format'

const emit = defineEmits<{ (e: 'detail'): void }>()

const WEEKDAY_KEYS = [
  'weekday.mon',
  'weekday.tue',
  'weekday.wed',
  'weekday.thu',
  'weekday.fri',
  'weekday.sat',
  'weekday.sun',
]

const bars = computed(() => focusSummary.value.last7)

const maxSec = computed(() => {
  let max = 0
  for (const bar of bars.value) {
    if (bar.sec > max) max = bar.sec
  }
  return max
})

function barHeight(sec: number): string {
  if (!(sec > 0) || !(maxSec.value > 0)) return '3px'
  const pct = Math.max(6, Math.min(100, Math.round((sec / maxSec.value) * 100)))
  return `${pct}%`
}

function barTitle(bar: WeekBar): string {
  const date = parseDayKey(bar.key)
  return tf('chart.barTitle', {
    date: date ? formatMonthDay(date.getTime()) : bar.key,
    dur: durationText(bar.sec),
  })
}

const ariaLabel = computed(() => bars.value
  .map((bar) => {
    const date = parseDayKey(bar.key)
    const label = date ? formatMonthDay(date.getTime()) : bar.key
    return `${label} ${durationText(bar.sec)}`
  })
  .join(', '))
</script>

<style scoped lang="scss">
.tm-chart {
  margin-top: 20px;
}

.tm-chart__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;
}

.tm-chart__head .tm-section-title {
  margin-bottom: 0;
}

.tm-chart__link {
  display: inline-flex;
  align-items: center;
  gap: 1px;
  height: 24px;
  margin: -4px -6px -4px 0;
  padding: 0 6px;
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

.tm-chart__link:hover {
  background: var(--tm-accent-soft);
}

.tm-chart__link:focus-visible {
  outline: 2px solid var(--tm-accent);
  outline-offset: 1px;
}

.tm-chart__link svg {
  display: block;
}

.tm-chart__bars {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 8px;
  align-items: end;
}

.tm-bar {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.tm-bar__track {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  width: 100%;
  height: 60px;
}

.tm-bar__fill {
  width: 16px;
  max-width: 70%;
  border-radius: 4px 4px 3px 3px;
  background: var(--tm-accent-bar);
  transition: height 0.35s cubic-bezier(0.2, 0.7, 0.2, 1), background-color 0.2s ease;
}

.tm-bar.is-today .tm-bar__fill {
  background: var(--tm-accent);
}

.tm-bar.is-empty .tm-bar__fill {
  background: var(--tm-track);
}

.tm-bar__label {
  font-size: 12px;
  line-height: 16px;
  color: var(--tm-muted);
}

.tm-bar.is-today .tm-bar__label {
  color: var(--tm-accent-text);
  font-weight: 600;
}
</style>
