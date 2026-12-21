<template>
  <div class="tm-task">
    <div
      class="tm-task__box"
      :class="{ 'is-locked': locked }"
    >
      <input
        class="tm-task__input"
        type="text"
        :value="timer.task"
        :placeholder="t('task.placeholder')"
        :disabled="locked"
        :title="locked ? t('task.lockedHint') : undefined"
        :aria-label="t('task.label')"
        maxlength="80"
        autocomplete="off"
        spellcheck="false"
        @input="onInput"
        @keydown.enter.prevent="onEnter"
      >
    </div>
    <button
      v-if="timer.docId"
      type="button"
      class="tm-doc tm-doc--link"
      :title="docTitleAttr"
      :aria-label="docTitleAttr"
      @click="openBlock(timer.docId)"
    >
      <svg
        class="tm-icon"
        width="13"
        height="13"
        aria-hidden="true"
      >
        <use xlink:href="#iconTomatoDoc" />
      </svg>
      <span class="tm-doc__title">{{ docLabel }}</span>
    </button>
    <div
      v-else-if="!locked"
      class="tm-doc tm-doc--hint"
    >
      <svg
        class="tm-icon"
        width="13"
        height="13"
        aria-hidden="true"
      >
        <use xlink:href="#iconTomatoDoc" />
      </svg>
      <span class="tm-doc__title">{{ t('doc.autoHint') }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import {
  t,
  tf,
} from '@/core/i18n'
import {
  setTask,
  startTimer,
  timer,
} from '@/core/timer'
import { openBlock } from '@/services/insert'
import { sanitizeInline } from '@/utils/format'

const locked = computed(() => timer.status !== 'idle')

const docLabel = computed(() => sanitizeInline(timer.docTitle, 40) || t('doc.open'))

const docTitleAttr = computed(() => {
  const title = sanitizeInline(timer.docTitle, 80)
  return title ? tf('doc.openNamed', { title }) : t('doc.open')
})

function onInput(e: Event) {
  setTask((e.target as HTMLInputElement).value)
}

function onEnter() {
  if (!locked.value) startTimer()
}
</script>

<style scoped lang="scss">
.tm-task {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.tm-task__box {
  display: flex;
  align-items: center;
  height: 36px;
  padding: 0 12px;
  border: 1px solid transparent;
  border-radius: 9px;
  background: var(--tm-ctrl);
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.tm-task__box:focus-within {
  border-color: var(--tm-accent);
  background: var(--b3-theme-background);
}

.tm-task__box.is-locked:focus-within {
  border-color: transparent;
  background: var(--tm-ctrl);
}

.tm-task__input {
  flex: 1 1 auto;
  min-width: 0;
  height: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--b3-theme-on-background);
  font-family: inherit;
  font-size: 13px;
  line-height: 34px;
  outline: none;
}

.tm-task__input::placeholder {
  color: var(--tm-muted);
  opacity: 0.75;
}

.tm-task__input:disabled {
  cursor: default;
  opacity: 1;
  -webkit-text-fill-color: var(--b3-theme-on-background);
}

.tm-doc {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  font-size: 12px;
  line-height: 16px;
  font-family: inherit;
  text-align: left;
  color: var(--tm-muted);
}

.tm-doc--hint {
  padding: 0;
}

.tm-doc--link {
  align-self: flex-start;
  max-width: 100%;
  padding: 3px 8px;
  margin: -3px -8px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.tm-doc--link:hover {
  background: var(--tm-hover);
  color: var(--b3-theme-on-background);
}

.tm-doc--link:focus-visible {
  outline: 2px solid var(--tm-accent);
  outline-offset: 1px;
}

.tm-doc__title {
  flex: 0 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tm-icon {
  flex: none;
  display: block;
}
</style>
