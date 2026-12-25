import type { ActionId } from '~/shared/shortcuts'
import type { Settings } from '~/shared/settings'
import type { LocalizedMessage, MessageKey } from '~/shared/i18n'

function msg(key: MessageKey, params?: Record<string, string | number>): LocalizedMessage {
  return { key, params }
}

export interface ToastLike {
  show: (text: string | LocalizedMessage, options?: { key?: string; duration?: number; enabled?: boolean }) => void
}

export type FullscreenResult = 'entered' | 'exited' | 'unsupported'

export interface ActionRuntime {
  video: HTMLVideoElement
  settings: Settings
  toast: ToastLike
  notify: (message: LocalizedMessage | string) => void
  getVideos: () => HTMLVideoElement[]
  selectedIndex: number
  selectIndex: (index: number) => void
  tempDisabled: boolean
  setTempDisabled: (value: boolean) => void
  toggleHelp: () => void
  toggleFullscreen: (video: HTMLVideoElement) => Promise<FullscreenResult>
  saveSitePreference: () => void
  getActionKeyLabel: (action: ActionId) => string
  notifyStateChange?: () => void
}

export interface ABLoopState {
  a: number | null
  b: number | null
}

const abStates = new WeakMap<HTMLVideoElement, ABLoopState>()

export function getABLoopState(video: HTMLVideoElement): ABLoopState | undefined {
  return abStates.get(video)
}

export function clearABLoopState(video: HTMLVideoElement) {
  abStates.delete(video)
}

export function handleABTimeUpdate(video: HTMLVideoElement) {
  const state = abStates.get(video)
  if (!state || state.a === null || state.b === null)
    return
  if (state.b > state.a && video.currentTime >= state.b - 0.02) {
    try {
      video.currentTime = state.a
    }
    catch {
      // 忽略无法 seek 的媒体
    }
  }
}

export function clampTime(video: HTMLVideoElement, time: number): number {
  const max = Number.isFinite(video.duration) ? video.duration : Number.POSITIVE_INFINITY
  return Math.min(Math.max(time, 0), max)
}

export function formatTimestamp(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0)
    seconds = 0
  const total = Math.floor(seconds)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const mm = String(m).padStart(2, '0')
  const ss = String(s).padStart(2, '0')
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}

export function seekVideo(video: HTMLVideoElement, delta: number): boolean {
  const target = clampTime(video, video.currentTime + delta)
  try {
    video.currentTime = target
    return true
  }
  catch {
    return false
  }
}

export function adjustPlaybackRate(video: HTMLVideoElement, delta: number): number {
  const next = Math.min(Math.max(Number((video.playbackRate + delta).toFixed(2)), 0.1), 16)
  try {
    video.playbackRate = next
  }
  catch {
    return video.playbackRate
  }
  return next
}

export function adjustVolume(video: HTMLVideoElement, delta: number): number {
  const next = Math.min(Math.max(Number((video.volume + delta).toFixed(2)), 0), 1)
  video.volume = next
  return next
}

interface AudioTrackLike {
  enabled: boolean
  label?: string
  language?: string
}

interface VideoWithAudioTracks extends HTMLVideoElement {
  audioTracks?: {
    length: number
    [index: number]: AudioTrackLike
  }
}

function formatStepNumber(step: number): string {
  return Number.isInteger(step) ? String(step) : String(Number(step.toFixed(2)))
}

function fallbackCopyText(text: string): boolean {
  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  Object.assign(textarea.style, {
    position: 'fixed',
    left: '-9999px',
    top: '0',
    opacity: '0',
  })
  document.body?.appendChild(textarea)
  textarea.select()
  let ok = false
  try {
    ok = typeof document.execCommand === 'function' && document.execCommand('copy')
  }
  catch {
    ok = false
  }
  textarea.remove()
  return ok
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  }
  catch {
    // 继续走降级方案
  }
  return fallbackCopyText(text)
}

function saveScreenshot(video: HTMLVideoElement, runtime: ActionRuntime) {
  if (!video.videoWidth || !video.videoHeight) {
    runtime.notify(msg('toast.screenshotEmpty'))
    return
  }
  try {
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      runtime.notify(msg('toast.screenshotFail'))
      return
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
    canvas.toBlob((blob) => {
      if (!blob) {
        runtime.notify(msg('toast.screenshotFail'))
        return
      }
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `video-frame-${formatTimestamp(video.currentTime).replace(/:/g, '-')}.png`
      link.style.display = 'none'
      document.body?.appendChild(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      runtime.notify(msg('toast.screenshotOk'))
    }, 'image/png')
  }
  catch {
    runtime.notify(msg('toast.screenshotFail'))
  }
}

function toggleSubtitles(video: HTMLVideoElement, runtime: ActionRuntime) {
  const tracks = video.textTracks
  if (!tracks || tracks.length === 0) {
    runtime.notify(msg('toast.subtitleNone'))
    return
  }
  let showing = -1
  for (let i = 0; i < tracks.length; i++) {
    if (tracks[i].mode === 'showing') {
      showing = i
      break
    }
  }
  if (showing >= 0) {
    for (let i = 0; i < tracks.length; i++)
      tracks[i].mode = 'disabled'
    runtime.notify(msg('toast.subtitleOff'))
    return
  }
  tracks[0].mode = 'showing'
  runtime.notify(msg('toast.subtitleOn'))
}

function cycleAudioTrack(video: HTMLVideoElement, runtime: ActionRuntime) {
  const media = video as VideoWithAudioTracks
  const tracks = media.audioTracks
  if (!tracks) {
    runtime.notify(msg('toast.audioUnsupported'))
    return
  }
  if (tracks.length <= 1) {
    runtime.notify(msg('toast.audioSingle'))
    return
  }
  let current = 0
  for (let i = 0; i < tracks.length; i++) {
    if (tracks[i].enabled) {
      current = i
      break
    }
  }
  const next = (current + 1) % tracks.length
  for (let i = 0; i < tracks.length; i++)
    tracks[i].enabled = i === next
  runtime.notify(msg('toast.audioSwitched', { index: next + 1, total: tracks.length }))
}

function togglePictureInPicture(video: HTMLVideoElement, runtime: ActionRuntime) {
  const run = async () => {
    try {
      if (document.pictureInPictureElement === video) {
        await document.exitPictureInPicture()
        runtime.notify(msg('toast.pipExit'))
        return
      }
      if (document.pictureInPictureEnabled === false || typeof video.requestPictureInPicture !== 'function') {
        runtime.notify(msg('toast.pipUnsupported'))
        return
      }
      await video.requestPictureInPicture()
      runtime.notify(msg('toast.pipEnter'))
    }
    catch {
      runtime.notify(msg('toast.pipFailed'))
    }
  }
  void run()
}

export async function executeAction(action: ActionId, runtime: ActionRuntime): Promise<void> {
  const { video, settings } = runtime
  const behavior = settings.behavior

  switch (action) {
    case 'playPause': {
      if (video.paused) {
        try {
          await video.play()
          runtime.notify(msg('toast.play'))
        }
        catch {
          runtime.notify(msg('toast.playFailed'))
        }
      }
      else {
        video.pause()
        runtime.notify(msg('toast.pause'))
      }
      return
    }
    case 'fullscreen': {
      try {
        const result = await runtime.toggleFullscreen(video)
        if (result === 'entered')
          runtime.notify(msg('toast.fullscreen'))
        else if (result === 'exited')
          runtime.notify(msg('toast.exitFullscreen'))
        else
          runtime.notify(msg('toast.fullscreenUnsupported'))
      }
      catch {
        runtime.notify(msg('toast.fullscreenFailed'))
      }
      return
    }
    case 'seekBack':
    case 'seekForward':
    case 'seekBackLarge':
    case 'seekForwardLarge': {
      const step = (action === 'seekBackLarge' || action === 'seekForwardLarge')
        ? behavior.seekStep * 2
        : behavior.seekStep
      const direction = (action === 'seekBack' || action === 'seekBackLarge') ? -1 : 1
      const delta = direction * step
      if (seekVideo(video, delta)) {
        const seconds = formatStepNumber(step)
        runtime.notify(direction > 0
          ? msg('toast.seekForward', { seconds })
          : msg('toast.seekBack', { seconds }))
      }
      return
    }
    case 'frameBack':
    case 'frameForward': {
      video.pause()
      const frame = 1 / 30
      const delta = action === 'frameForward' ? frame : -frame
      if (seekVideo(video, delta))
        runtime.notify(action === 'frameForward' ? msg('toast.frameForward') : msg('toast.frameBack'))
      return
    }
    case 'speedDown':
    case 'speedUp':
    case 'speedReset': {
      if (action === 'speedReset') {
        try {
          video.playbackRate = 1
        }
        catch {
          // ignore
        }
      }
      else {
        adjustPlaybackRate(video, (action === 'speedUp' ? 1 : -1) * behavior.speedStep)
      }
      runtime.notify(msg('toast.speed', { rate: video.playbackRate.toFixed(2) }))
      runtime.saveSitePreference()
      return
    }
    case 'volumeDown':
    case 'volumeUp': {
      adjustVolume(video, (action === 'volumeUp' ? 1 : -1) * behavior.volumeStep)
      runtime.notify(msg('toast.volume', { percent: Math.round(video.volume * 100) }))
      runtime.saveSitePreference()
      return
    }
    case 'mute': {
      video.muted = !video.muted
      if (video.muted)
        runtime.notify(msg('toast.muted'))
      else
        runtime.notify(msg('toast.unmuted', { percent: Math.round(video.volume * 100) }))
      runtime.saveSitePreference()
      return
    }
    case 'previousVideo':
    case 'nextVideo': {
      const videos = runtime.getVideos()
      if (videos.length <= 1) {
        runtime.notify(msg('toast.onlyOneVideo'))
        return
      }
      const delta = action === 'nextVideo' ? 1 : -1
      const nextIndex = (runtime.selectedIndex + delta + videos.length) % videos.length
      runtime.selectIndex(nextIndex)
      runtime.notify(msg('toast.videoSwitched', { index: nextIndex + 1, total: videos.length }))
      return
    }
    case 'pictureInPicture': {
      togglePictureInPicture(video, runtime)
      return
    }
    case 'toggleLoop': {
      video.loop = !video.loop
      runtime.notifyStateChange?.()
      runtime.notify(video.loop ? msg('toast.loopOn') : msg('toast.loopOff'))
      return
    }
    case 'markA': {
      const existing = abStates.get(video)
      const state: ABLoopState = existing ?? { a: null, b: null }
      const resetInvalidB = state.b !== null && video.currentTime >= state.b
      state.a = video.currentTime
      if (resetInvalidB)
        state.b = null
      abStates.set(video, state)
      runtime.notifyStateChange?.()
      runtime.notify(resetInvalidB
        ? msg('toast.markAResetB', { time: formatTimestamp(state.a) })
        : msg('toast.markA', { time: formatTimestamp(state.a) }))
      return
    }
    case 'markB': {
      const state = abStates.get(video)
      if (!state || state.a === null) {
        runtime.notify(msg('toast.abNeedA'))
        return
      }
      if (video.currentTime <= state.a + 0.05) {
        runtime.notify(msg('toast.abInvalid'))
        return
      }
      state.b = video.currentTime
      runtime.notifyStateChange?.()
      runtime.notify(msg('toast.abLoopOn', {
        a: formatTimestamp(state.a),
        b: formatTimestamp(state.b),
      }))
      return
    }
    case 'clearAB': {
      const state = abStates.get(video)
      if (!state || (state.a === null && state.b === null)) {
        runtime.notify(msg('toast.abNoLoop'))
        return
      }
      abStates.delete(video)
      runtime.notifyStateChange?.()
      runtime.notify(msg('toast.abCleared'))
      return
    }
    case 'screenshot': {
      saveScreenshot(video, runtime)
      return
    }
    case 'copyTimestamp': {
      const timestamp = formatTimestamp(video.currentTime)
      void copyText(timestamp).then((ok) => {
        runtime.notify(ok ? msg('toast.timestampCopied', { time: timestamp }) : msg('toast.copyFailed'))
      })
      return
    }
    case 'toggleSubtitles': {
      toggleSubtitles(video, runtime)
      return
    }
    case 'cycleAudioTrack': {
      cycleAudioTrack(video, runtime)
      return
    }
    case 'toggleTempDisable': {
      const next = !runtime.tempDisabled
      runtime.setTempDisabled(next)
      if (next) {
        runtime.notify(msg('toast.tempDisabled', {
          key: runtime.getActionKeyLabel('toggleTempDisable'),
        }))
      }
      else {
        runtime.notify(msg('toast.tempEnabled'))
      }
      return
    }
    case 'help': {
      runtime.toggleHelp()
    }
  }
}

export const NON_REPEATABLE_ACTIONS: ReadonlySet<ActionId> = new Set<ActionId>([
  'playPause',
  'fullscreen',
  'mute',
  'previousVideo',
  'nextVideo',
  'pictureInPicture',
  'toggleLoop',
  'markA',
  'markB',
  'clearAB',
  'screenshot',
  'copyTimestamp',
  'toggleSubtitles',
  'cycleAudioTrack',
  'toggleTempDisable',
  'help',
])
