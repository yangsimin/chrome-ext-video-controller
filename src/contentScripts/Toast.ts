export interface ToastShowOptions {
  key?: string
  duration?: number
  enabled?: boolean
  position?: 'top-center' | 'bottom-right'
}

const TOAST_FADE_DURATION = 160

// 信息提示弹框：键帽 + 动作文案，固定覆盖层展示
export class Toast {
  private divEl: HTMLDivElement
  private keyEl: HTMLElement
  private textEl: HTMLSpanElement
  private container: HTMLElement
  private timer: ReturnType<typeof setTimeout> | undefined
  private transitionTimer: ReturnType<typeof setTimeout> | undefined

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

    this.divEl.append(this.keyEl, this.textEl)
  }

  show(text = '', options: ToastShowOptions = {}) {
    clearTimeout(this.timer)
    clearTimeout(this.transitionTimer)
    this.timer = undefined
    this.transitionTimer = undefined

    if (options.enabled === false) {
      this.divEl.remove()
      return
    }

    this.textEl.textContent = text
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
    if (!this.divEl.isConnected)
      this.container.append(this.divEl)

    this.timer = setTimeout(() => {
      this.timer = undefined
      this._hide()
    }, options.duration ?? 1000)
  }

  private _hide() {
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
