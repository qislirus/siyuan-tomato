<template>
  <div
    ref="rootEl"
    class="tomato-app"
  >
    <template v-if="appReady">
      <StatsDetail
        v-if="view === 'stats'"
        @back="backToMain"
      />
      <template v-else>
        <header class="tm-header">
          <div
            class="tm-seg"
            :class="{ 'is-locked': locked }"
            role="tablist"
            :aria-label="t('mode.label')"
          >
            <span
              class="tm-seg__thumb"
              :class="{ 'is-right': isCountup }"
              aria-hidden="true"
            />
            <button
              type="button"
              role="tab"
              class="tm-seg__btn"
              :class="{ 'is-active': !isCountup }"
              :aria-selected="!isCountup"
              :disabled="locked"
              @click="selectMode('countdown')"
            >
              {{ t('mode.countdown') }}
            </button>
            <button
              type="button"
              role="tab"
              class="tm-seg__btn"
              :class="{ 'is-active': isCountup }"
              :aria-selected="isCountup"
              :disabled="locked"
              @click="selectMode('countup')"
            >
              {{ t('mode.countup') }}
            </button>
          </div>
          <button
            type="button"
            class="tm-iconbtn"
            :title="t('action.settings')"
            :aria-label="t('action.settings')"
            @click="openSettings"
          >
            <svg
              class="tm-icon"
              width="16"
              height="16"
              aria-hidden="true"
            >
              <use xlink:href="#iconTomatoSliders" />
            </svg>
          </button>
        </header>

        <section class="tm-timer">
          <TimerRing />
          <TaskInput />
          <div
            v-if="showPresets"
            class="tm-presets"
            role="group"
            :aria-label="t('presets.label')"
          >
            <span class="tm-presets__unit">{{ t('unit.minute') }}</span>
            <div class="tm-presets__list">
              <button
                v-for="min in presetChips"
                :key="min"
                type="button"
                class="tm-chip"
                :class="{ 'is-active': min === timer.durationMin }"
                :aria-pressed="min === timer.durationMin"
                :title="tf('presets.title', { n: min })"
                @click="selectDuration(min)"
              >
                {{ min }}
              </button>
            </div>
          </div>
          <div
            class="tm-actions"
            :class="{ 'is-single': isIdle }"
          >
            <button
              type="button"
              class="tm-btn tm-btn--primary"
              @click="toggleTimer"
            >
              {{ primaryLabel }}
            </button>
            <button
              v-if="!isIdle"
              type="button"
              class="tm-btn tm-btn--ghost"
              @click="finishTimer"
            >
              {{ t('action.finish') }}
            </button>
          </div>
        </section>

        <div
          class="tm-divider"
          role="separator"
        />

        <StatsSummary />
        <WeekChart @detail="openDetail" />
        <HistoryList />
      </template>
    </template>
  </div>
</template>

<script setup lang="ts">
import {
  computed,
  nextTick,
  ref,
} from 'vue'
import { appReady } from '@/core/appState'
import {
  getPluginInstance,
  t,
  tf,
} from '@/core/i18n'
import { settings } from '@/core/settings'
import {
  finishTimer,
  selectDuration,
  selectMode,
  timer,
  toggleTimer,
} from '@/core/timer'
import HistoryList from './HistoryList.vue'
import StatsDetail from './StatsDetail.vue'
import StatsSummary from './StatsSummary.vue'
import TaskInput from './TaskInput.vue'
import TimerRing from './TimerRing.vue'
import WeekChart from './WeekChart.vue'

const rootEl = ref<HTMLElement | null>(null)
const view = ref<'main' | 'stats'>('main')
let mainScrollTop = 0

function openDetail() {
  mainScrollTop = rootEl.value?.scrollTop ?? 0
  view.value = 'stats'
  void nextTick(() => {
    if (rootEl.value) rootEl.value.scrollTop = 0
  })
}

function backToMain() {
  view.value = 'main'
  void nextTick(() => {
    if (rootEl.value) rootEl.value.scrollTop = mainScrollTop
  })
}

const locked = computed(() => timer.status !== 'idle')
const isIdle = computed(() => timer.status === 'idle')
const isCountup = computed(() => timer.mode === 'countup')
const showPresets = computed(() => !isCountup.value && isIdle.value)

const presetChips = computed(() => {
  const set = new Set<number>(settings.presets)
  set.add(timer.durationMin)
  return [...set].sort((a, b) => a - b)
})

const primaryLabel = computed(() => {
  if (timer.status === 'running') return t('action.pause')
  if (timer.status === 'paused') return t('action.resume')
  return t('action.start')
})

function openSettings() {
  getPluginInstance()?.openSetting()
}
</script>

<style scoped lang="scss">
.tm-header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.tm-seg {
  position: relative;
  flex: 1 1 auto;
  display: grid;
  grid-template-columns: 1fr 1fr;
  height: 34px;
  padding: 3px;
  border-radius: 9px;
  background: var(--tm-seg-bg);
}

.tm-seg__thumb {
  position: absolute;
  top: 3px;
  left: 3px;
  width: calc(50% - 3px);
  height: calc(100% - 6px);
  border-radius: 6px;
  background: var(--tm-seg-thumb);
  box-shadow: var(--tm-seg-thumb-shadow);
  pointer-events: none;
  transition: transform 0.22s cubic-bezier(0.2, 0.7, 0.2, 1);
}

.tm-seg__thumb.is-right {
  transform: translateX(100%);
}

.tm-seg__btn {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 0 8px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  font-size: 13px;
  line-height: 1;
  font-weight: 500;
  white-space: nowrap;
  color: var(--tm-muted);
  cursor: pointer;
  transition: color 0.15s ease;
}

.tm-seg__btn:hover:not(:disabled) {
  color: var(--b3-theme-on-background);
}

.tm-seg__btn.is-active {
  color: var(--b3-theme-on-background);
  font-weight: 600;
}

.tm-seg__btn:disabled {
  cursor: default;
}

.tm-seg.is-locked .tm-seg__btn:not(.is-active) {
  opacity: 0.55;
}

.tm-seg__btn:focus-visible {
  outline: 2px solid var(--tm-accent);
  outline-offset: 1px;
}

.tm-iconbtn {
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

.tm-iconbtn:hover {
  background: var(--tm-hover);
  color: var(--b3-theme-on-background);
}

.tm-iconbtn:focus-visible {
  outline: 2px solid var(--tm-accent);
  outline-offset: 1px;
}

.tm-icon {
  display: block;
}

.tm-timer {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-top: 18px;
}

.tm-presets {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.tm-presets__unit {
  flex: none;
  font-size: 12px;
  line-height: 16px;
  color: var(--tm-muted);
}

.tm-presets__list {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  padding: 3px;
  margin: -3px;
  overflow-x: auto;
  scrollbar-width: thin;
}

.tm-chip {
  flex: none;
  min-width: 36px;
  height: 28px;
  padding: 0 10px;
  border: 0;
  border-radius: 7px;
  background: var(--tm-ctrl);
  font-size: 13px;
  line-height: 1;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: var(--tm-muted);
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.tm-chip:hover {
  background: var(--tm-ctrl-hover);
  color: var(--b3-theme-on-background);
}

.tm-chip.is-active {
  background: var(--tm-accent-soft);
  color: var(--tm-accent-text);
  font-weight: 600;
}

.tm-chip:focus-visible {
  outline: 2px solid var(--tm-accent);
  outline-offset: 0;
}

.tm-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-top: 2px;
}

.tm-actions.is-single {
  grid-template-columns: 1fr;
}

.tm-btn {
  height: 40px;
  padding: 0 16px;
  border: 0;
  border-radius: 10px;
  font-size: 14px;
  line-height: 1;
  font-weight: 600;
  letter-spacing: 0.01em;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.tm-btn:focus-visible {
  outline: 2px solid var(--tm-accent);
  outline-offset: 2px;
}

.tm-btn--primary {
  background: var(--tm-accent-fill);
  color: #fff;
}

.tm-btn--primary:hover {
  background: var(--tm-accent-fill-hover);
}

.tm-btn--ghost {
  background: var(--tm-ctrl);
  color: var(--b3-theme-on-background);
}

.tm-btn--ghost:hover {
  background: var(--tm-ctrl-hover);
}

.tm-divider {
  flex: none;
  height: 1px;
  margin: 22px 0;
  background: var(--tm-line);
}
</style>
