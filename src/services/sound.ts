let audioCtx: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  try {
    if (!audioCtx) {
      const Ctor = window.AudioContext || (window as any).webkitAudioContext
      if (!Ctor) return null
      audioCtx = new Ctor()
    }
    return audioCtx
  } catch {
    return null
  }
}

function playTone(ctx: AudioContext, freq: number, startAt: number, duration: number, peak: number) {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(freq, startAt)
  gain.gain.setValueAtTime(0.0001, startAt)
  gain.gain.exponentialRampToValueAtTime(peak, startAt + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration)
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(startAt)
  osc.stop(startAt + duration + 0.03)
}

/** 结束提示音：两个上行音（E5 → A5），纯 WebAudio，无音频资源 */
export function playFinishSound() {
  const ctx = getAudioContext()
  if (!ctx) return
  const schedule = () => {
    try {
      const start = ctx.currentTime + 0.03
      playTone(ctx, 659.25, start, 0.18, 0.07)
      playTone(ctx, 880, start + 0.16, 0.36, 0.08)
    } catch (err) {
      console.warn('[siyuan-tomato] 提示音播放失败', err)
    }
  }
  try {
    if (ctx.state === 'suspended') {
      ctx.resume().then(schedule).catch(() => {})
    } else {
      schedule()
    }
  } catch (err) {
    console.warn('[siyuan-tomato] 提示音播放失败', err)
  }
}
