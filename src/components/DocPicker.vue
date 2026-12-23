<template>
  <div
    class="tomato-app tm-picker"
    role="dialog"
    aria-modal="true"
    :aria-label="t('picker.title')"
  >
    <div
      class="tm-picker__overlay"
      @click="close"
    />
    <div class="tm-picker__panel">
      <div class="tm-picker__search">
        <svg
          class="tm-picker__search-icon"
          width="15"
          height="15"
          aria-hidden="true"
        >
          <use xlink:href="#iconTomatoSearch" />
        </svg>
        <input
          ref="inputEl"
          v-model="keyword"
          type="text"
          class="tm-picker__input"
          :placeholder="t('picker.placeholder')"
          :aria-label="t('picker.placeholder')"
          maxlength="60"
          autocomplete="off"
          spellcheck="false"
          @keydown.down.prevent="move(1)"
          @keydown.up.prevent="move(-1)"
          @keydown.enter.prevent="choose"
          @keydown.esc.prevent="close"
        >
      </div>
      <div
        ref="listEl"
        class="tm-picker__list"
        role="listbox"
        :aria-label="t('picker.title')"
      >
        <div
          v-if="loading"
          class="tm-picker__state"
        >
          {{ t('picker.loading') }}
        </div>
        <div
          v-else-if="failed"
          class="tm-picker__state is-error"
        >
          {{ t('picker.failed') }}
        </div>
        <div
          v-else-if="docs.length === 0"
          class="tm-picker__state"
        >
          {{ t('picker.empty') }}
        </div>
        <template v-else>
          <button
            v-for="(doc, index) in docs"
            :key="doc.id"
            type="button"
            class="tm-picker__item"
            :class="{ 'is-active': index === active }"
            role="option"
            :aria-selected="index === active"
            @mouseenter="active = index"
            @click="pick(doc)"
          >
            <span class="tm-picker__title">{{ doc.title }}</span>
            <span
              v-if="doc.meta"
              class="tm-picker__meta"
            >{{ doc.meta }}</span>
          </button>
        </template>
      </div>
      <div class="tm-picker__foot">
        {{ t('picker.hint') }}
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from 'vue'
import {
  lsNotebooks,
  searchDocsByTitle,
} from '@/api'
import { t } from '@/core/i18n'
import { sanitizeInline } from '@/utils/format'

interface PickedDoc {
  id: string
  title: string
}

const props = defineProps<{
  onPick: (doc: PickedDoc) => void
  onClose: () => void
}>()

interface DocRow {
  id: string
  title: string
  meta: string
}

const keyword = ref('')
const docs = ref<DocRow[]>([])
const active = ref(0)
const loading = ref(true)
const failed = ref(false)
const inputEl = ref<HTMLInputElement | null>(null)
const listEl = ref<HTMLElement | null>(null)

let seq = 0
let debounceTimer: ReturnType<typeof setTimeout> | null = null
let notebookNames: Record<string, string> | null = null
let disposed = false

async function loadNotebookNames(): Promise<Record<string, string>> {
  if (notebookNames) return notebookNames
  try {
    const res = await lsNotebooks()
    const map: Record<string, string> = {}
    for (const nb of res?.notebooks ?? []) {
      if (nb?.id) map[nb.id] = nb.name || ''
    }
    notebookNames = map
  } catch {
    notebookNames = {}
  }
  return notebookNames
}

/** hpath 形如「/父文档/当前文档」，去掉末尾自身标题后作为父路径展示 */
function parentPath(hpath: string, rawTitle: string): string {
  const clean = String(hpath ?? '').replace(/\/+$/, '')
  if (!clean) return ''
  const suffix = `/${rawTitle}`
  const parent = rawTitle && clean.endsWith(suffix) ? clean.slice(0, -suffix.length) : clean
  return parent.replace(/^\/+/, '')
}

async function fetchDocs(kw: string) {
  const mySeq = ++seq
  loading.value = true
  failed.value = false
  try {
    const [rows, names] = await Promise.all([searchDocsByTitle(kw, 30), loadNotebookNames()])
    if (disposed || mySeq !== seq) return
    const list: DocRow[] = []
    for (const row of rows as any[]) {
      const id = typeof row?.id === 'string' ? row.id : ''
      if (!id) continue
      const rawTitle = typeof row?.content === 'string' ? row.content : ''
      const title = sanitizeInline(rawTitle, 120) || t('picker.untitled')
      const nb = names[String(row?.box ?? '')] ?? ''
      const parent = parentPath(String(row?.hpath ?? ''), rawTitle)
      list.push({
        id,
        title,
        meta: [nb, parent].filter(Boolean).join(' · '),
      })
    }
    docs.value = list
    active.value = 0
  } catch {
    if (disposed || mySeq !== seq) return
    docs.value = []
    failed.value = true
  } finally {
    if (!disposed && mySeq === seq) loading.value = false
  }
}

watch(keyword, (kw) => {
  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    debounceTimer = null
    void fetchDocs(kw.trim())
  }, 250)
})

function scrollActive() {
  void nextTick(() => {
    const el = listEl.value?.querySelector<HTMLElement>('.tm-picker__item.is-active')
    el?.scrollIntoView({ block: 'nearest' })
  })
}

function move(step: number) {
  const len = docs.value.length
  if (!len) return
  active.value = (active.value + step + len) % len
  scrollActive()
}

function close() {
  props.onClose()
}

function pick(doc: DocRow) {
  props.onPick({
    id: doc.id,
    title: doc.title,
  })
  props.onClose()
}

function choose() {
  if (loading.value || failed.value) return
  const doc = docs.value[active.value]
  if (doc) pick(doc)
}

function onDocKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    e.preventDefault()
    close()
  }
}

onMounted(() => {
  document.addEventListener('keydown', onDocKeydown)
  void nextTick(() => {
    inputEl.value?.focus()
  })
  void fetchDocs('')
})

onBeforeUnmount(() => {
  disposed = true
  document.removeEventListener('keydown', onDocKeydown)
  if (debounceTimer) clearTimeout(debounceTimer)
})
</script>

<style scoped lang="scss">
.tm-picker {
  position: fixed;
  inset: 0;
  z-index: 2147483000;
  display: block;
  padding: 0;
  overflow: hidden;
}

.tm-picker__overlay {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.32);
}

.tm-picker__panel {
  position: relative;
  display: flex;
  flex-direction: column;
  width: min(440px, calc(100vw - 32px));
  max-height: min(520px, calc(100vh - 96px));
  margin: 10vh auto 0;
  border-radius: 12px;
  background: var(--b3-theme-surface);
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.28), 0 0 0 1px var(--tm-line);
  overflow: hidden;
}

.tm-picker__search {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: none;
  padding: 10px 14px;
  border-bottom: 1px solid var(--tm-line);
  color: var(--tm-muted);
}

.tm-picker__search-icon {
  flex: none;
  display: block;
}

.tm-picker__input {
  flex: 1 1 auto;
  min-width: 0;
  height: 28px;
  padding: 0;
  border: 0;
  outline: none;
  background: transparent;
  font-family: inherit;
  font-size: 14px;
  line-height: 28px;
  color: var(--b3-theme-on-background);
}

.tm-picker__input::placeholder {
  color: var(--tm-faint);
}

.tm-picker__list {
  flex: 1 1 auto;
  min-height: 88px;
  overflow-y: auto;
  padding: 6px;
  scrollbar-width: thin;
}

.tm-picker__state {
  padding: 24px 12px;
  text-align: center;
  font-size: 13px;
  line-height: 18px;
  color: var(--tm-muted);
}

.tm-picker__state.is-error {
  color: var(--b3-theme-error);
}

.tm-picker__item {
  display: flex;
  flex-direction: column;
  gap: 2px;
  width: 100%;
  padding: 7px 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  text-align: left;
  cursor: pointer;
}

.tm-picker__item.is-active {
  background: var(--tm-accent-soft);
}

.tm-picker__title {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  line-height: 18px;
  font-weight: 500;
  color: var(--b3-theme-on-background);
}

.tm-picker__item.is-active .tm-picker__title {
  color: var(--tm-accent-text);
}

.tm-picker__meta {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 11px;
  line-height: 15px;
  color: var(--tm-muted);
}

.tm-picker__foot {
  flex: none;
  padding: 7px 12px;
  border-top: 1px solid var(--tm-line);
  font-size: 11px;
  line-height: 16px;
  text-align: center;
  color: var(--tm-faint);
}
</style>
