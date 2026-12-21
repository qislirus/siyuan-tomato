import { ref } from 'vue'

/** 持久化数据加载完成后置为 true，面板据此避免闪烁默认值 */
export const appReady = ref(false)
