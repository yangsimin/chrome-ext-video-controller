import type { Context, Plugin } from '../types'

// 暂停 / 播放
export class PausePlugin implements Plugin {
  onKeyUp({ event }: Context) {
    const { key } = event
    const mapKeys = [' ']
    if (mapKeys.includes(key))
      return true

    return false
  }

  onKeyDown({ event, video, toast }: Context) {
    const { key } = event
    const mapKeys = [' ']
    if (!mapKeys.includes(key))
      return false

    // 长按空格时忽略自动重复，避免播放状态反复切换
    if (event.repeat)
      return true

    if (video.paused) {
      video.play().catch(() => toast.show('播放失败'))
      toast.show('播放')
    }
    else {
      video.pause()
      toast.show('暂停')
    }

    return true
  }
}
