import { afterEach, describe, expect, it, vi } from 'vitest'
import { Toast } from '../Toast'

afterEach(() => {
  vi.useRealTimers()
  document.documentElement.innerHTML = ''
})

describe('toast HUD', () => {
  it('renders keycap + text, honors disabled and auto hides', () => {
    vi.useFakeTimers()
    const container = document.createElement('div')
    document.documentElement.appendChild(container)
    const toast = new Toast(container)

    toast.show('速度：1.4x', { key: 'C', duration: 500, position: 'bottom-right' })
    const el = container.querySelector('.vc-toast')
    expect(el).toBeTruthy()
    expect(el?.classList.contains('vc-toast--bottom-right')).toBe(true)
    expect(el?.querySelector('.vc-toast-key')?.textContent).toBe('C')
    expect(el?.querySelector('.vc-toast-text')?.textContent).toBe('速度：1.4x')
    const progress = el?.querySelector('.vc-toast-progress') as HTMLElement | null
    expect(progress).toBeTruthy()
    expect(progress?.style.animationDuration).toBe('500ms')

    vi.advanceTimersByTime(500)
    expect((el as HTMLElement).style.opacity).toBe('0')
    vi.advanceTimersByTime(200)
    expect(container.querySelector('.vc-toast')).toBeNull()

    toast.show('不会显示', { enabled: false })
    expect(container.querySelector('.vc-toast')).toBeNull()
  })

  it('replaces existing toast content in place', () => {
    vi.useFakeTimers()
    const container = document.createElement('div')
    document.documentElement.appendChild(container)
    const toast = new Toast(container)
    toast.show('播放', { key: 'Space', duration: 1000 })
    const first = container.querySelector('.vc-toast')
    toast.show('暂停', { key: 'Space', duration: 1000 })
    expect(container.querySelectorAll('.vc-toast').length).toBe(1)
    expect(container.querySelector('.vc-toast')).toBe(first)
    expect(container.querySelector('.vc-toast-text')?.textContent).toBe('暂停')

    toast.show('无键帽提示', { duration: 1000 })
    expect((container.querySelector('.vc-toast-key') as HTMLElement | null)?.hidden).toBe(true)
  })
})
