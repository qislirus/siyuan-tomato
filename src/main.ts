import type { App as VueApp } from 'vue'
import { createApp } from 'vue'
import DockApp from '@/components/DockApp.vue'

interface MountedApp {
  app: VueApp
  el: HTMLElement
}

let mounted: MountedApp | null = null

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

export function unmountAll() {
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
