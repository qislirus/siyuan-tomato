<template>
  <section class="tm-stats">
    <div class="tm-stat">
      <div class="tm-stat__label">
        {{ t('stats.today') }}
      </div>
      <div class="tm-stat__value">
        <span class="tm-stat__num">{{ todayMinutes }}</span>
        <span class="tm-stat__unit">{{ t('unit.minute') }}</span>
      </div>
      <div class="tm-stat__meta">
        {{ countText(focusSummary.todayCount) }}
      </div>
    </div>
    <div class="tm-stat">
      <div class="tm-stat__label">
        {{ t('stats.week') }}
      </div>
      <div class="tm-stat__value">
        <span class="tm-stat__num">{{ weekMinutes }}</span>
        <span class="tm-stat__unit">{{ t('unit.minute') }}</span>
      </div>
      <div class="tm-stat__meta">
        {{ countText(focusSummary.weekCount) }}
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { t } from '@/core/i18n'
import { focusSummary } from '@/core/records'
import { countText } from '@/services/statsText'
import { minutesOf } from '@/utils/format'

const todayMinutes = computed(() => minutesOf(focusSummary.value.todaySec))
const weekMinutes = computed(() => minutesOf(focusSummary.value.weekSec))
</script>

<style scoped lang="scss">
.tm-stats {
  display: grid;
  grid-template-columns: 1fr 1fr;
  padding: 12px 0;
  border-radius: 10px;
  background: var(--tm-panel);
}

.tm-stat {
  min-width: 0;
  padding: 0 14px;
}

.tm-stat + .tm-stat {
  border-left: 1px solid var(--tm-line);
}

.tm-stat__label {
  font-size: 12px;
  line-height: 16px;
  color: var(--tm-muted);
}

.tm-stat__value {
  display: flex;
  align-items: baseline;
  gap: 4px;
  margin-top: 4px;
}

.tm-stat__num {
  font-size: 22px;
  line-height: 26px;
  font-weight: 600;
  letter-spacing: -0.01em;
  font-variant-numeric: tabular-nums;
  color: var(--b3-theme-on-background);
}

.tm-stat__unit {
  font-size: 12px;
  line-height: 16px;
  color: var(--tm-muted);
}

.tm-stat__meta {
  margin-top: 2px;
  font-size: 12px;
  line-height: 16px;
  color: var(--tm-muted);
}
</style>
