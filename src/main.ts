import type { App as VueApp } from 'vue'
import { createApp } from 'vue'
import DockApp from '@/components/DockApp.vue'
import DocPicker from '@/components/DocPicker.vue'

interface MountedApp {
  app: VueApp
  el: HTMLElement
}

let mounted: MountedApp | null = null
let picker: MountedApp | null = null

/** 把侧边栏面板挂载到 dock 容器；可被多次调用（先卸载再重建） */
export function mountDockApp(el: HTMLElement) {
  unmountAll()
  el.innerHTML = ''
  el.classList.add('tomato-dock-root')
  const app = createApp(DockApp)
  app.mount(el)
  mounted = {
    app,
    el,
  }
}

export interface PickedDoc {
  id: string
  title: string
}

/** 打开文档选择器弹窗（挂在 body 上，关闭时自动卸载） */
export function openDocPicker(onPick: (doc: PickedDoc) => void) {
  closeDocPicker()
  const el = document.createElement('div')
  document.body.appendChild(el)
  const app = createApp(DocPicker, {
    onPick,
    onClose: () => {
      closeDocPicker()
    },
  })
  app.mount(el)
  picker = {
    app,
    el,
  }
}

export function closeDocPicker() {
  if (!picker) return
  const {
    app,
    el,
  } = picker
  picker = null
  try {
    app.unmount()
  } catch (err) {
    console.warn('[siyuan-tomato] 卸载文档选择器失败', err)
  }
  el.remove()
}

export function unmountAll() {
  closeDocPicker()
  if (!mounted) return
  const {
    app,
    el,
  } = mounted
  mounted = null
  try {
    app.unmount()
  } catch (err) {
    console.warn('[siyuan-tomato] 卸载面板失败', err)
  }
  el.innerHTML = ''
  el.classList.remove('tomato-dock-root')
}
