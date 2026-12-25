import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

import App from '../views/App.vue'
import { setLanguage } from '~/shared/i18n'

const mocks = vi.hoisted(() => {
  const storageData: Record<string, unknown> = {}
  const changeListeners = new Set<(changes: Record<string, { newValue?: unknown }>, area: string) => void>()
  const mockBrowser = {
    storage: {
      local: {
        async get(key: string) {
          return { [key]: storageData[key] }
        },
        async set(values: Record<string, unknown>) {
          const changes: Record<string, { newValue?: unknown }> = {}
          for (const [key, value] of Object.entries(values)) {
            storageData[key] = value
            changes[key] = { newValue: value }
          }
          changeListeners.forEach(listener => listener(changes, 'local'))
        },
      },
      onChanged: {
        addListener: (listener: (changes: Record<string, { newValue?: unknown }>, area: string) => void) => changeListeners.add(listener),
        removeListener: (listener: (changes: Record<string, { newValue?: unknown }>, area: string) => void) => changeListeners.delete(listener),
      },
    },
  }
  return { storageData, changeListeners, mockBrowser }
})

vi.mock('webextension-polyfill', () => ({
  default: mocks.mockBrowser,
  storage: mocks.mockBrowser.storage,
}))

function dispatchKey(key: string, options: KeyboardEventInit = {}) {
  window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options }))
}

describe('content App integration', () => {
  beforeEach(() => {
    Object.defineProperty(navigator, 'language', { value: 'zh-CN', configurable: true })
    Object.keys(mocks.storageData).forEach(key => delete mocks.storageData[key])
    mocks.changeListeners.clear()
    setLanguage('zh-CN')
    document.body.innerHTML = ''
  })

  afterEach(() => setLanguage('zh-CN'))

  it('mounts HUD for a video, handles shortcuts and help overlay', async () => {
    const video = document.createElement('video')
    video.setAttribute('src', 'https://example.com/movie.mp4')
    document.body.appendChild(video)

    const overlay = document.createElement('div')
    document.body.appendChild(overlay)

    const wrapper = mount(App, {
      global: { provide: { overlayRoot: overlay } },
      attachTo: document.body,
    })
    await flushPromises()

    expect(wrapper.find('.vc-dock').exists()).toBe(true)

    dispatchKey('x')
    expect(video.playbackRate).toBeCloseTo(0.8, 2)
    expect(overlay.querySelector('.vc-toast-key')?.textContent).toBe('x')
    expect(overlay.querySelector('.vc-toast-text')?.textContent).toBe('速度：0.80x')

    const next = { schemaVersion: 1, feedback: { language: 'en' } }
    mocks.storageData['video-controller:settings'] = next
    mocks.changeListeners.forEach(listener => listener({ 'video-controller:settings': { newValue: next } }, 'local'))
    await flushPromises()
    expect(overlay.querySelector('.vc-toast-text')?.textContent).toBe('Speed: 0.80x')
    expect(video.playbackRate).toBeCloseTo(0.8, 2)

    dispatchKey('?', { shiftKey: true })
    await flushPromises()
    expect(wrapper.find('.vc-help-backdrop').exists()).toBe(true)
    expect(wrapper.find('.vc-help-panel').text()).toContain('Keyboard Shortcuts')

    dispatchKey('Escape')
    await flushPromises()
    expect(wrapper.find('.vc-help-backdrop').exists()).toBe(false)

    // 输入框中不触发快捷键
    const input = document.createElement('input')
    document.body.appendChild(input)
    input.focus()
    const rateBefore = video.playbackRate
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'x', bubbles: true, cancelable: true }))
    expect(video.playbackRate).toBe(rateBefore)

    wrapper.unmount()
  })

  it('shows source count on the dock and opens help from the source list', async () => {
    const first = document.createElement('video')
    first.setAttribute('src', 'https://example.com/a.mp4')
    const second = document.createElement('video')
    second.setAttribute('src', 'https://example.com/b.mp4')
    document.body.append(first, second)

    const overlay = document.createElement('div')
    document.body.appendChild(overlay)

    const wrapper = mount(App, {
      global: { provide: { overlayRoot: overlay } },
      attachTo: document.body,
    })
    await flushPromises()

    expect(wrapper.find('.vc-dock__count').text()).toBe('2')
    expect(wrapper.findAll('.vc-video-list__item')).toHaveLength(2)

    await wrapper.find('.vc-video-list__help').trigger('click')
    await flushPromises()
    expect(wrapper.find('.vc-help-backdrop').exists()).toBe(true)

    dispatchKey('Escape')
    await flushPromises()
    expect(wrapper.find('.vc-help-backdrop').exists()).toBe(false)
    wrapper.unmount()
  })

  it('hides HUD when site is disabled in settings', async () => {
    mocks.storageData['video-controller:settings'] = {
      schemaVersion: 1,
      sites: { localhost: { disabled: true } },
    }
    const video = document.createElement('video')
    video.setAttribute('src', 'https://example.com/movie.mp4')
    document.body.appendChild(video)

    const wrapper = mount(App, {
      global: { provide: { overlayRoot: document.body.appendChild(document.createElement('div')) } },
    })
    await flushPromises()

    expect(wrapper.find('.vc-dock').exists()).toBe(false)
    dispatchKey('x')
    expect(video.playbackRate).toBe(1)
    wrapper.unmount()
  })
})
