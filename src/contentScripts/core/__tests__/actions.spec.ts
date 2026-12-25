import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  adjustPlaybackRate,
  adjustVolume,
  executeAction,
  formatTimestamp,
  getABLoopState,
  handleABTimeUpdate,
  seekVideo,
} from '../actions'
import type { ActionRuntime } from '../actions'
import { createDefaultSettings } from '~/shared/settings'
import { messageText, setLanguage } from '~/shared/i18n'
import type { LocalizedMessage } from '~/shared/i18n'

interface FakeVideo extends Partial<HTMLVideoElement> {
  currentTime: number
  duration: number
  paused: boolean
  playbackRate: number
  volume: number
  muted: boolean
  loop: boolean
}

function createVideo(overrides: Partial<FakeVideo> = {}): FakeVideo {
  const video: FakeVideo = {
    currentTime: 10,
    duration: 60,
    paused: true,
    playbackRate: 1,
    volume: 0.5,
    muted: false,
    loop: false,
    play: vi.fn(function (this: FakeVideo) {
      this.paused = false
      return Promise.resolve()
    }),
    pause: vi.fn(function (this: FakeVideo) {
      this.paused = true
    }),
    ...overrides,
  }
  return video
}

function createRuntime(video: FakeVideo, overrides: Partial<ActionRuntime> = {}) {
  const notifications: string[] = []
  const settings = createDefaultSettings()
  const selectIndex = vi.fn()
  let tempDisabled = false
  let helpToggled = false
  let saved = 0
  const runtime: ActionRuntime = {
    video: video as unknown as HTMLVideoElement,
    settings,
    toast: { show: vi.fn() },
    notify: (message: LocalizedMessage | string) => notifications.push(typeof message === 'string' ? message : messageText(message)),
    getVideos: () => [video as unknown as HTMLVideoElement],
    selectedIndex: 0,
    selectIndex,
    get tempDisabled() {
      return tempDisabled
    },
    setTempDisabled: (value: boolean) => {
      tempDisabled = value
    },
    toggleHelp: () => {
      helpToggled = true
    },
    toggleFullscreen: vi.fn(async () => 'entered' as const),
    saveSitePreference: () => {
      saved += 1
    },
    getActionKeyLabel: () => 'Alt + Shift + V',
    ...overrides,
  }
  return {
    runtime,
    notifications,
    selectIndex,
    isTempDisabled: () => tempDisabled,
    isHelpToggled: () => helpToggled,
    savedCount: () => saved,
  }
}

beforeEach(() => {
  setLanguage('zh-CN')
})

describe('pure media helpers', () => {
  it('formats timestamps', () => {
    expect(formatTimestamp(0)).toBe('00:00')
    expect(formatTimestamp(65.9)).toBe('01:05')
    expect(formatTimestamp(3661)).toBe('1:01:01')
    expect(formatTimestamp(Number.NaN)).toBe('00:00')
  })

  it('seeks within [0, duration] and handles non-finite duration', () => {
    const short = createVideo({ currentTime: 1, duration: 60 })
    seekVideo(short as unknown as HTMLVideoElement, -10)
    expect(short.currentTime).toBe(0)
    seekVideo(short as unknown as HTMLVideoElement, 100)
    expect(short.currentTime).toBe(60)

    const live = createVideo({ currentTime: 5, duration: Number.POSITIVE_INFINITY })
    seekVideo(live as unknown as HTMLVideoElement, 10)
    expect(live.currentTime).toBe(15)
  })

  it('clamps playback rate and volume', () => {
    const video = createVideo({ playbackRate: 15.9, volume: 0.95 })
    expect(adjustPlaybackRate(video as unknown as HTMLVideoElement, 0.2)).toBe(16)
    expect(adjustPlaybackRate(video as unknown as HTMLVideoElement, -100)).toBe(0.1)
    expect(adjustVolume(video as unknown as HTMLVideoElement, 1)).toBe(1)
    expect(adjustVolume(video as unknown as HTMLVideoElement, -2)).toBe(0)
  })
})

describe('action execution', () => {
  it('toggles play/pause and handles play failure', async () => {
    const video = createVideo({ paused: true })
    const { runtime, notifications } = createRuntime(video)
    await executeAction('playPause', runtime)
    expect(video.paused).toBe(false)
    expect(notifications.at(-1)).toBe('播放')

    await executeAction('playPause', runtime)
    expect(video.paused).toBe(true)
    expect(notifications.at(-1)).toBe('暂停')

    const failing = createVideo({
      paused: true,
      play: vi.fn(() => Promise.reject(new Error('blocked'))),
    })
    const failed = createRuntime(failing)
    await executeAction('playPause', failed.runtime)
    expect(failed.notifications.at(-1)).toBe('播放失败')
  })

  it('uses configured seek step and shows direction', async () => {
    const video = createVideo({ currentTime: 10, duration: 60 })
    const { runtime, notifications } = createRuntime(video)
    runtime.settings.behavior.seekStep = 5
    await executeAction('seekForward', runtime)
    expect(video.currentTime).toBe(15)
    expect(notifications.at(-1)).toBe('前进：5 秒')
    await executeAction('seekBackLarge', runtime)
    expect(video.currentTime).toBe(5)
    expect(notifications.at(-1)).toBe('后退：10 秒')
  })

  it('steps frames by ~1/30s after pausing', async () => {
    const video = createVideo({ currentTime: 10, paused: false })
    const { runtime, notifications } = createRuntime(video)
    await executeAction('frameForward', runtime)
    expect(video.paused).toBe(true)
    expect(video.currentTime).toBeCloseTo(10 + 1 / 30, 4)
    expect(notifications.at(-1)).toBe('下一帧')
    await executeAction('frameBack', runtime)
    expect(video.currentTime).toBeCloseTo(10, 4)
  })

  it('adjusts speed with configured step and saves site preference', async () => {
    const video = createVideo({ playbackRate: 1 })
    const { runtime, notifications, savedCount } = createRuntime(video)
    runtime.settings.behavior.speedStep = 0.5
    await executeAction('speedUp', runtime)
    expect(video.playbackRate).toBe(1.5)
    expect(notifications.at(-1)).toBe('速度：1.50x')
    await executeAction('speedReset', runtime)
    expect(video.playbackRate).toBe(1)
    expect(savedCount()).toBe(2)
  })

  it('adjusts volume and mute state', async () => {
    const video = createVideo({ volume: 0.5, muted: false })
    const { runtime, notifications } = createRuntime(video)
    runtime.settings.behavior.volumeStep = 0.25
    await executeAction('volumeUp', runtime)
    expect(video.volume).toBe(0.75)
    expect(notifications.at(-1)).toBe('音量：75%')
    await executeAction('mute', runtime)
    expect(video.muted).toBe(true)
    expect(notifications.at(-1)).toBe('静音')
    await executeAction('mute', runtime)
    expect(video.muted).toBe(false)
    expect(notifications.at(-1)).toBe('取消静音：75%')
  })

  it('cycles videos and reports single-video state', async () => {
    const video = createVideo()
    const { runtime, selectIndex, notifications } = createRuntime(video)
    await executeAction('nextVideo', runtime)
    expect(selectIndex).not.toHaveBeenCalled()
    expect(notifications.at(-1)).toBe('当前页面只有一个视频')

    const videos = [video, createVideo(), createVideo()].map(item => item as unknown as HTMLVideoElement)
    runtime.getVideos = () => videos
    runtime.selectedIndex = 2
    await executeAction('nextVideo', runtime)
    expect(selectIndex).toHaveBeenLastCalledWith(0)
    expect(notifications.at(-1)).toBe('视频 1/3')
    runtime.selectedIndex = 0
    await executeAction('previousVideo', runtime)
    expect(selectIndex).toHaveBeenLastCalledWith(2)
  })

  it('handles single loop and A-B validation/looping', async () => {
    const video = createVideo({ currentTime: 10, duration: 60 })
    const { runtime, notifications } = createRuntime(video)
    await executeAction('toggleLoop', runtime)
    expect(video.loop).toBe(true)
    expect(notifications.at(-1)).toBe('单视频循环已开启')

    await executeAction('markB', runtime)
    expect(notifications.at(-1)).toBe('请先设置 A 点')

    await executeAction('markA', runtime)
    expect(getABLoopState(video as unknown as HTMLVideoElement)?.a).toBe(10)
    expect(notifications.at(-1)).toBe('A 点：00:10')

    video.currentTime = 10
    await executeAction('markB', runtime)
    expect(notifications.at(-1)).toBe('B 点必须晚于 A 点')

    video.currentTime = 20
    await executeAction('markB', runtime)
    expect(getABLoopState(video as unknown as HTMLVideoElement)?.b).toBe(20)
    expect(notifications.at(-1)).toBe('A-B 循环：00:10 - 00:20')

    video.currentTime = 20
    handleABTimeUpdate(video as unknown as HTMLVideoElement)
    expect(video.currentTime).toBe(10)

    await executeAction('clearAB', runtime)
    expect(getABLoopState(video as unknown as HTMLVideoElement)).toBeUndefined()
    expect(notifications.at(-1)).toBe('已清除 A-B 循环')
    await executeAction('clearAB', runtime)
    expect(notifications.at(-1)).toBe('当前没有 A-B 循环')
  })

  it('toggles temporary disable and help', async () => {
    const video = createVideo()
    const { runtime, isTempDisabled, isHelpToggled, notifications } = createRuntime(video)
    await executeAction('toggleTempDisable', runtime)
    expect(isTempDisabled()).toBe(true)
    expect(notifications.at(-1)).toBe('快捷键已临时暂停，按 Alt + Shift + V 恢复')
    await executeAction('toggleTempDisable', runtime)
    expect(isTempDisabled()).toBe(false)
    expect(notifications.at(-1)).toBe('快捷键已恢复')

    await executeAction('help', runtime)
    expect(isHelpToggled()).toBe(true)
  })

  it('maps fullscreen results to feedback and catches failures', async () => {
    const video = createVideo()
    const { runtime, notifications } = createRuntime(video)
    await executeAction('fullscreen', runtime)
    expect(notifications.at(-1)).toBe('全屏')

    runtime.toggleFullscreen = vi.fn(async () => 'exited' as const)
    await executeAction('fullscreen', runtime)
    expect(notifications.at(-1)).toBe('退出全屏')

    runtime.toggleFullscreen = vi.fn(async () => {
      throw new Error('denied')
    })
    await executeAction('fullscreen', runtime)
    expect(notifications.at(-1)).toBe('全屏失败')
  })

  it('notifies unsupported subtitles when no tracks exist', async () => {
    const video = createVideo({ textTracks: { length: 0 } as unknown as TextTrackList })
    const { runtime, notifications } = createRuntime(video)
    await executeAction('toggleSubtitles', runtime)
    expect(notifications.at(-1)).toBe('当前视频没有字幕')
  })
})
