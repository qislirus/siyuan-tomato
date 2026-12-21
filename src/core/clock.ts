import { ref } from 'vue'

/** 共享时钟：计时器心跳与跨天统计翻页都读它 */
export const clockNow = ref(Date.now())
