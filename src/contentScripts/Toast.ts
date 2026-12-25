const TOAST_TEXT_COLOR = '#ff5159'
const TOAST_BACKGROUND = 'rgba(0,0,0,0.9)'
const TOAST_TEXT_SIZE = '20px'
const TOAST_FADE_DURATION = 1000

// 信息提示弹框
export class Toast {
  private divEl: HTMLDivElement
  private container: HTMLElement
  private timer: ReturnType<typeof setTimeout> | undefined
  private transitionTimer: ReturnType<typeof setTimeout> | undefined

  constructor(container: HTMLElement = document.documentElement) {
    this.container = container
    this.timer = undefined
    this.transitionTimer = undefined
    // 1. 创建 toast 标签
    this.divEl = document.createElement('div')
    // 2. 初始化样式
    const style = {
      position: 'fixed',
      left: 0,
      top: 0,
      fontSize: TOAST_TEXT_SIZE,
      fontWeight: '700',
      color: TOAST_TEXT_COLOR,
      padding: '20px',
      margin: '20px',
      zIndex: '99999999999999999',
      backgroundColor: TOAST_BACKGROUND,
      borderRadius: '99999px',
      pointerEvents: 'none',
    }
    Object.assign(this.divEl.style, style)
  }

  // 展示toast
  show(text = '未设置文字', duration = 1000) {
    clearTimeout(this.timer)
    clearTimeout(this.transitionTimer)
    this.timer = undefined
    this.transitionTimer = undefined

    this.divEl.textContent = text
    this._resetOpacity()
    if (!this.divEl.isConnected)
      this.container.append(this.divEl)

    this.timer = setTimeout(() => {
      this.timer = undefined
      this._hide()
    }, duration)
  }

  // 淡出并移除
  private _hide() {
    if (!this.divEl.isConnected)
      return

    this.divEl.style.transition = `${TOAST_FADE_DURATION}ms`
    this.divEl.style.opacity = '0'
    this.transitionTimer = setTimeout(() => {
      this.transitionTimer = undefined
      this.divEl.remove()
    }, TOAST_FADE_DURATION)
  }

  // 重置样式
  private _resetOpacity() {
    const style = {
      opacity: 1,
      transition: 'none',
    }
    Object.assign(this.divEl.style, style)
  }
}
