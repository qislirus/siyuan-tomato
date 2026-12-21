function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`
}

/** 本地时区的 HH:mm */
export function formatClock(ts: number): string {
  const d = new Date(ts)
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`
}

/** HH:mm–HH:mm（连接号为 en dash） */
export function formatTimeRange(startTs: number, endTs: number): string {
  return `${formatClock(startTs)}–${formatClock(endTs)}`
}

/** 本地时区的 yyyy-MM-dd（不要用 toISOString，那是 UTC） */
export function dayKey(ts: number): string {
  const d = new Date(ts)
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

export function startOfDay(ts: number): number {
  const d = new Date(ts)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
}

/** 周一为一周的第一天 */
export function startOfWeek(ts: number): number {
  const d = new Date(ts)
  const offset = (d.getDay() + 6) % 7
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - offset).getTime()
}

export function addDays(ts: number, days: number): number {
  const d = new Date(ts)
  return new Date(
    d.getFullYear(),
    d.getMonth(),
    d.getDate() + days,
    d.getHours(),
    d.getMinutes(),
    d.getSeconds(),
    d.getMilliseconds(),
  ).getTime()
}

/** 0 = 周一 … 6 = 周日 */
export function weekdayIndex(ts: number): number {
  return (new Date(ts).getDay() + 6) % 7
}

/** 计时器数字：mm:ss，满一小时显示 h:mm:ss */
export function formatTimerSec(totalSecInput: number): string {
  const totalSec = Math.max(0, Math.floor(totalSecInput))
  const h = Math.floor(totalSec / 3600)
  const m = Math.floor((totalSec % 3600) / 60)
  const s = totalSec % 60
  return h > 0 ? `${h}:${pad2(m)}:${pad2(s)}` : `${pad2(m)}:${pad2(s)}`
}

/** 秒 → 展示用分钟数：0 秒为 0，其余至少 1 分钟 */
export function minutesOf(sec: number): number {
  if (!(sec > 0)) return 0
  return Math.max(1, Math.round(sec / 60))
}

/** 把秒格式化为「N 分钟 / N min」：不足 60 秒时显示秒 */
export function formatDurationText(sec: number, minutesLabel: string, secondsLabel: string): string {
  if (sec <= 0) return minutesLabel.replace('{n}', '0')
  if (sec < 60) return secondsLabel.replace('{n}', String(Math.max(1, Math.round(sec))))
  return minutesLabel.replace('{n}', String(minutesOf(sec)))
}

function currentLocale(): string {
  const lang = (typeof window !== 'undefined' && (window as any).siyuan?.config?.appearance?.lang) || 'zh_CN'
  return String(lang).replace('_', '-')
}

function intlFormat(ts: number, options: Intl.DateTimeFormatOptions): string {
  try {
    return new Intl.DateTimeFormat(currentLocale(), options).format(new Date(ts))
  } catch {
    const d = new Date(ts)
    return `${d.getMonth() + 1}/${d.getDate()}`
  }
}

/** 本地化的月日，如「12月21日」/「Dec 21」 */
export function formatMonthDay(ts: number): string {
  return intlFormat(ts, {
    month: 'short',
    day: 'numeric',
  })
}

/** 本地化的完整日期；跨年时带年份 */
export function formatDateLabel(ts: number, withYear: boolean): string {
  const options: Intl.DateTimeFormatOptions = withYear
    ? {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }
    : {
        month: 'short',
        day: 'numeric',
      }
  return intlFormat(ts, options)
}

/** 本地化的年月，如「2026年12月」/「December 2026」 */
export function formatMonthLabel(ts: number): string {
  return intlFormat(ts, {
    year: 'numeric',
    month: 'long',
  })
}

/** 数字月日，如「12/21」，用于紧凑的坐标轴标签 */
export function formatNumericMonthDay(ts: number): string {
  const d = new Date(ts)
  return `${d.getMonth() + 1}/${d.getDate()}`
}

/** 解析 yyyy-MM-dd 为本地时间当天零点的 Date */
export function parseDayKey(key: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key)
  if (!m) return null
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
}

export function escapeHtml(text: string): string {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** 压缩空白、去换行并截断，用于输入框/标题等单行展示 */
export function sanitizeInline(text: string, max = 80): string {
  const clean = String(text ?? '').replace(/\s+/g, ' ').trim()
  return clean.length > max ? clean.slice(0, max).trim() : clean
}

/** 清洗块引用锚文本：去掉会破坏 ((id "anchor")) 语法的字符 */
export function sanitizeAnchor(text: string, max = 80): string {
  const clean = String(text ?? '')
    .replace(/[\r\n]+/g, ' ')
    .replace(/["'()（）`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  return clean.length > max ? clean.slice(0, max).trim() : clean
}
