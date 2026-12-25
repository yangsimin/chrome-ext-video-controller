import type { Context, Plugin } from '../types'

// 控制音量
export class VolumePlugin implements Plugin {
  // 音量调节步长：0.1 = 10%
  VOLUME_STEP = 0.1
  MIN_VOLUME = 0
  MAX_VOLUME = 1

  onKeyUp() {
    return false
  }

  onKeyDown({ event, video, toast }: Context) {
    const { key } = event
    const mapKeys = ['j', 'k', 'm']
    if (!mapKeys.includes(key))
      return false

    // 长按静音键时忽略自动重复，避免静音状态反复切换
    if (key === 'm' && event.repeat)
      return true

    let volume = video.volume
    switch (key) {
      case 'j':
        volume -= this.VOLUME_STEP
        video.volume = Math.min(Math.max(+volume.toFixed(2), this.MIN_VOLUME), this.MAX_VOLUME)
        break
      case 'k':
        volume += this.VOLUME_STEP
        video.volume = Math.min(Math.max(+volume.toFixed(2), this.MIN_VOLUME), this.MAX_VOLUME)
        break
      case 'm':
        video.muted = !video.muted
        break
    }

    const volumePercent = Math.round(video.volume * 100)
    if (key === 'm')
      toast.show(video.muted ? '静音' : `取消静音：${volumePercent}%`)
    else
      toast.show(`音量：${volumePercent}%`)

    return true
  }
}
