export type TimerStatus = 'idle' | 'running' | 'paused'

export type TimerMode = 'countdown' | 'countup'

/** ask: 结束时弹窗询问；auto: 结束时直接写入日记；manual: 不询问也不自动写，仅保存在历史中 */
export type DailyWriteMode = 'ask' | 'auto' | 'manual'

export interface TimerState {
  status: TimerStatus
  mode: TimerMode
  /** 倒计时目标时长（分钟），正向计时时该值无意义 */
  durationMin: number
  /** 当前运行段的墙钟锚点；暂停时为 null */
  startedAt: number | null
  /** 本次专注第一次开始时的墙钟时间（跨暂停保持不变），用于展示起止时刻 */
  sessionStartedAt: number | null
  /** 本次运行段之前已累计的毫秒数 */
  accumulatedMs: number
  task: string
  docId: string
  docTitle: string
}

export interface SessionRecord {
  id: string
  mode: TimerMode
  /** 专注开始时的墙钟时间 */
  startedAt: number
  /** 专注结束时的墙钟时间 */
  finishedAt: number
  /** 有效专注秒数（不含暂停） */
  durationSec: number
  /** 倒计时的目标秒数；正向计时为 0 */
  plannedSec: number
  /** 倒计时提前结束为 false，其余为 true */
  completed: boolean
  task: string
  docId: string
  docTitle: string
  /** 展示用标签，同时作为块引用的锚文本，如「🍅 14:05–14:30 · 25 分钟 · 写周报」 */
  label: string
  /** 日记中记录块的 id；未写入时为空字符串 */
  recordBlockId: string
  dailyWritten: boolean
  dailyError?: string
}

export interface TomatoSettings {
  defaultMode: TimerMode
  defaultMinutes: number
  presets: number[]
  sound: boolean
  dailyWriteMode: DailyWriteMode
  /** 日记所在笔记本 id；空字符串表示自动（跟随思源当前日记笔记本） */
  dailyNotebook: string
}

export interface DayBucket {
  key: string
  records: SessionRecord[]
  totalSec: number
}

export interface WeekBar {
  key: string
  /** 0 = 周一 … 6 = 周日 */
  weekday: number
  sec: number
  isToday: boolean
}

export interface FocusSummary {
  todaySec: number
  todayCount: number
  weekSec: number
  weekCount: number
  last7: WeekBar[]
  byDay: DayBucket[]
}

/** 详细数据页柱状图的一根柱 */
export interface ChartBar {
  key: string
  /** 坐标轴标签；空字符串表示该列不显示标签 */
  label: string
  sec: number
  title: string
  /** 柱体高亮（今日或峰值） */
  highlight?: boolean
  /** 坐标轴标签高亮（今日） */
  labelHi?: boolean
}
