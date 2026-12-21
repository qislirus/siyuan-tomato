<template>
  <div
    class="tm-bars"
    :class="{
      'is-mid': isMid,
      'is-dense': isDense,
    }"
    role="img"
    :aria-label="description"
  >
    <div
      v-for="bar in bars"
      :key="bar.key"
      class="tm-bars__col"
      aria-hidden="true"
      :title="bar.title"
    >
      <div class="tm-bars__track">
        <div
          class="tm-bars__fill"
          :class="{
            'is-hi': bar.highlight,
            'is-empty': bar.sec <= 0,
          }"
          :style="{ height: barHeight(bar.sec) }"
        />
      </div>
      <div class="tm-bars__axis">
        <span
          v-if="bar.label"
          class="tm-bars__tick"
          :class="{ 'is-hi': bar.labelHi }"
        >{{ bar.label }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ChartBar } from '@/types/tomato'
import { computed } from 'vue'

const props = defineProps<{
  bars: ChartBar[]
  /** 无障碍名称（aria-label） */
  description: string
}>()

const isMid = computed(() => props.bars.length > 8 && props.bars.length <= 20)
const isDense = computed(() => props.bars.length > 20)

const maxSec = computed(() => {
  let max = 0
  for (const bar of props.bars) {
    if (bar.sec > max) max = bar.sec
  }
  return max
})

function barHeight(sec: number): string {
  if (!(sec > 0) || !(maxSec.value > 0)) return '3px'
  const pct = Math.max(6, Math.min(100, Math.round((sec / maxSec.value) * 100)))
  return `${pct}%`
}
</script>

<style scoped lang="scss">
.tm-bars {
  display: flex;
  align-items: stretch;
  gap: 6px;
}

.tm-bars.is-mid {
  gap: 4px;
}

.tm-bars.is-dense {
  gap: 2px;
}

.tm-bars__col {
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.tm-bars__track {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  height: 84px;
}

.tm-bars__fill {
  width: 100%;
  max-width: 18px;
  border-radius: 4px 4px 2px 2px;
  background: var(--tm-accent-bar);
  transition: height 0.35s cubic-bezier(0.2, 0.7, 0.2, 1), background-color 0.2s ease;
}

.tm-bars__fill.is-hi {
  background: var(--tm-accent);
}

.tm-bars__fill.is-empty {
  background: var(--tm-track);
}

.tm-bars__col:hover .tm-bars__fill:not(.is-empty) {
  background: var(--tm-accent);
}

.tm-bars.is-dense .tm-bars__fill {
  border-radius: 2px 2px 1px 1px;
}

.tm-bars__axis {
  position: relative;
  height: 18px;
}

.tm-bars__tick {
  position: absolute;
  top: 3px;
  left: 50%;
  transform: translateX(-50%);
  font-size: 11px;
  line-height: 14px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  color: var(--tm-muted);
}

.tm-bars__tick.is-hi {
  color: var(--tm-accent-text);
  font-weight: 600;
}
</style>
