import type { Context, Plugin } from '../types'

export class ScreenPlugin implements Plugin {
  onKeyUp() {
    return false
  }

  onKeyDown({ event, video, toast }: Context) {
    const { key } = event
    const mapKeys = ['f']
    if (!mapKeys.includes(key))
      return false

    // 长按 f 时忽略自动重复，避免反复进入/退出全屏
    if (event.repeat)
      return true

    if (document.fullscreenElement) {
      document.exitFullscreen()
        .then(() => toast.show('退出全屏'))
        .catch(() => {})
    }
    else if (typeof video.requestFullscreen === 'function') {
      video.requestFullscreen()
        .then(() => toast.show('全屏'))
        .catch(() => toast.show('全屏失败'))
    }
    else {
      toast.show('当前视频不支持全屏')
    }

    return true
  }
}
