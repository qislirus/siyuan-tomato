<template>
  <div
    class="tm-ring"
    :class="ringClass"
    role="img"
    :aria-label="ariaLabel"
  >
    <svg
      class="tm-ring__svg"
      viewBox="0 0 200 200"
      aria-hidden="true"
    >
      <circle
        class="tm-ring__track"
        cx="100"
        cy="100"
        r="88"
      />
      <circle
        class="tm-ring__progress"
        cx="100"
        cy="100"
        r="88"
        :style="progressStyle"
      />
    </svg>
    <div class="tm-ring__center">
      <div
        class="tm-ring__time"
        :class="{ 'is-long': timeLong }"
      >
        {{ timeText }}
      </div>
      <div class="tm-ring__status">
        {{ statusText }}
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { clockNow } from '@/core/clock'
import {
  t,
  tf,
} from '@/core/i18n'
import {
  elapsedAt,
  plannedMs,
  remainingAt,
  timer,
} from '@/core/timer'
import { formatTimerSec } from '@/utils/format'

const RADIUS = 88
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

const isCountdown = computed(() => timer.mode === 'countdown')
const elapsed = computed(() => elapsedAt(clockNow.value))

const timeText = computed(() => {
  if (isCountdown.value) {
    return formatTimerSec(Math.ceil(remainingAt(clockNow.value) / 1000))
  }
  return formatTimerSec(Math.floor(elapsed.value / 1000))
})
const timeLong = computed(() => timeText.value.length > 5)

const progress = computed(() => {
  if (timer.status === 'idle') return 0
  // 正向计时没有终点：运行/暂停时显示整环（靠呼吸/变淡表达状态）
  if (!isCountdown.value) return 1
  const planned = plannedMs()
  if (!(planned > 0)) return 0
  return Math.min(1, Math.max(0, elapsed.value / planned))
})

const progressStyle = computed(() => ({
  strokeDasharray: `${CIRCUMFERENCE}`,
  strokeDashoffset: `${CIRCUMFERENCE * (1 - progress.value)}`,
}))

const ringClass = computed(() => ({
  'is-idle': timer.status === 'idle',
  'is-running': timer.status === 'running',
  'is-paused': timer.status === 'paused',
  'is-countup': !isCountdown.value,
}))

const statusText = computed(() => {
  if (timer.status === 'running') return t('status.running')
  if (timer.status === 'paused') return t('status.paused')
  return t('status.idle')
})

const ariaLabel = computed(() => {
  const key = isCountdown.value ? 'ring.ariaRemaining' : 'ring.ariaElapsed'
  return tf(key, { time: timeText.value })
})
</script>

<style scoped lang="scss">
.tm-ring {
  position: relative;
  width: 188px;
  height: 188px;
  margin: 2px auto;
}

.tm-ring__svg {
  display: block;
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
}

.tm-ring__track {
  fill: none;
  stroke: var(--tm-track);
  stroke-width: 7;
}

.tm-ring__progress {
  fill: none;
  stroke: var(--tm-accent);
  stroke-width: 7;
  stroke-linecap: round;
  transition: stroke-dashoffset 0.3s linear, opacity 0.25s ease;
}

.tm-ring.is-idle .tm-ring__progress {
  transition: opacity 0.25s ease;
}

.tm-ring.is-countup.is-running .tm-ring__progress {
  animation: tm-breathe 2.4s ease-in-out infinite;
}

.tm-ring.is-paused .tm-ring__progress {
  opacity: 0.45;
}

@keyframes tm-breathe {
  0%,
  100% {
    opacity: 0.55;
  }

  50% {
    opacity: 1;
  }
}

.tm-ring__center {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  pointer-events: none;
}

.tm-ring__time {
  font-size: 44px;
  line-height: 44px;
  font-weight: 600;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  color: var(--b3-theme-on-background);
}

.tm-ring__time.is-long {
  font-size: 34px;
  line-height: 40px;
}

.tm-ring__status {
  font-size: 12px;
  line-height: 16px;
  color: var(--tm-muted);
  transition: color 0.2s ease;
}

.tm-ring.is-running .tm-ring__status {
  color: var(--tm-accent-text);
}

.tm-ring.is-paused .tm-ring__status {
  color: var(--tm-muted);
}
</style>
