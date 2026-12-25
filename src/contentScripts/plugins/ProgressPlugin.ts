import type { Context, Plugin } from '../types'

// 控制播放进度
export class ProgressPlugin implements Plugin {
  // 前进/后退的步长：3s
  TIME_STEP = 3

  onKeyUp() {
    return false
  }

  onKeyDown({ event, video, toast }: Context) {
    const { key } = event
    const deltaMap: Record<string, number> = {
      h: -this.TIME_STEP,
      l: this.TIME_STEP,
      H: -this.TIME_STEP * 2,
      L: this.TIME_STEP * 2,
    }
    const delta = deltaMap[key]
    if (delta === undefined)
      return false

    const maxTime = Number.isFinite(video.duration) ? video.duration : Number.POSITIVE_INFINITY
    const targetTime = Math.min(Math.max(video.currentTime + delta, 0), maxTime)

    try {
      video.currentTime = targetTime
    }
    catch {
      return true
    }

    toast.show(`${delta > 0 ? '前进' : '后退'}：${Math.abs(delta)}s`)
    return true
  }
}
