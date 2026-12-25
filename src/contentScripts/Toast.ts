import { watch } from 'vue'
import type { LocalizedMessage } from '~/shared/i18n'
import { locale, messageText } from '~/shared/i18n'

export interface ToastShowOptions {
  key?: string
  duration?: number
  enabled?: boolean
  position?: 'top-center' | 'bottom-right'
}

const TOAST_FADE_DURATION = 160

// 信息提示：键帽 + 动作文案 + 剩余时长进度条，固定覆盖层展示
export class Toast {
  private divEl: HTMLDivElement
  private keyEl: HTMLElement
  private textEl: HTMLSpanElement
  private progressEl: HTMLSpanElement
  private container: HTMLElement
  private timer: ReturnType<typeof setTimeout> | undefined
  private transitionTimer: ReturnType<typeof setTimeout> | undefined
  private message: string | LocalizedMessage | null = null
  private stopLocaleWatch: (() => void) | undefined

  constructor(container: HTMLElement = document.documentElement) {
    this.container = container
    this.timer = undefined
    this.transitionTimer = undefined

    this.divEl = document.createElement('div')
    this.divEl.className = 'vc-toast vc-toast--top-center'
    this.divEl.setAttribute('role', 'status')
    this.divEl.setAttribute('aria-live', 'polite')

    this.keyEl = document.createElement('kbd')
    this.keyEl.className = 'vc-toast-key'

    this.textEl = document.createElement('span')
    this.textEl.className = 'vc-toast-text'

    this.progressEl = document.createElement('span')
    this.progressEl.className = 'vc-toast-progress'
    this.progressEl.setAttribute('aria-hidden', 'true')

    this.divEl.append(this.keyEl, this.textEl, this.progressEl)
  }

  show(text: string | LocalizedMessage = '', options: ToastShowOptions = {}) {
    clearTimeout(this.timer)
    clearTimeout(this.transitionTimer)
    this.timer = undefined
    this.transitionTimer = undefined

    if (options.enabled === false) {
      this.divEl.remove()
      return
    }

    const duration = options.duration ?? 1000

    this.message = text
    this.updateText()
    this.stopLocaleWatch?.()
    this.stopLocaleWatch = typeof text === 'string'
      ? undefined
      : watch(locale, () => this.updateText())
    if (options.key) {
      this.keyEl.textContent = options.key
      this.keyEl.hidden = false
    }
    else {
      this.keyEl.textContent = ''
      this.keyEl.hidden = true
    }

    this.divEl.classList.toggle('vc-toast--bottom-right', options.position === 'bottom-right')
    this.divEl.classList.toggle('vc-toast--top-center', options.position !== 'bottom-right')

    this._resetOpacity()
    this._restartProgress(duration)
    if (!this.divEl.isConnected)
      this.container.append(this.divEl)

    this.timer = setTimeout(() => {
      this.timer = undefined
      this._hide()
    }, duration)
  }

  private _restartProgress(duration: number) {
    this.progressEl.style.animation = 'none'
    // 强制重排以重新开始倒计时动画
    void this.progressEl.offsetWidth
    this.progressEl.style.animation = ''
    this.progressEl.style.animationDuration = `${duration}ms`
  }

  private updateText() {
    this.textEl.textContent = typeof this.message === 'string'
      ? this.message
      : messageText(this.message)
  }

  private _hide() {
    this.stopLocaleWatch?.()
    this.stopLocaleWatch = undefined
    if (!this.divEl.isConnected)
      return

    this.divEl.style.transition = `opacity ${TOAST_FADE_DURATION}ms ease-in`
    this.divEl.style.opacity = '0'
    this.transitionTimer = setTimeout(() => {
      this.transitionTimer = undefined
      this.divEl.remove()
    }, TOAST_FADE_DURATION)
  }

  private _resetOpacity() {
    this.divEl.style.transition = 'none'
    this.divEl.style.opacity = '1'
  }
}
