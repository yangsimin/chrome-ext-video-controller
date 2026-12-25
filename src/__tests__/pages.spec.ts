import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

import { setLanguage } from '../shared/i18n'
import Popup from '../popup/Popup.vue'
import Options from '../options/Options.vue'

const mocks = vi.hoisted(() => {
  const storageData: Record<string, unknown> = {}
  const changedListeners = new Set<(changes: Record<string, { newValue?: unknown }>, area: string) => void>()

  const storageLocal = {
    async get(key: string) {
      return { [key]: storageData[key] }
    },
    async set(values: Record<string, unknown>) {
      const changes: Record<string, { newValue?: unknown }> = {}
      for (const [key, value] of Object.entries(values)) {
        storageData[key] = value
        changes[key] = { newValue: value }
      }
      changedListeners.forEach(listener => listener(changes, 'local'))
    },
  }

  const mockBrowser = {
    storage: {
      local: storageLocal,
      onChanged: {
        addListener: (listener: (changes: Record<string, { newValue?: unknown }>, area: string) => void) => changedListeners.add(listener),
        removeListener: (listener: (changes: Record<string, { newValue?: unknown }>, area: string) => void) => changedListeners.delete(listener),
      },
    },
    tabs: {
      query: vi.fn(async () => [{ id: 1, url: 'https://example.com/watch?v=1' }]),
      sendMessage: vi.fn(async () => ({
        videoCount: 2,
        selectedIndex: 0,
        siteDisabled: false,
        tempDisabled: false,
        globalEnabled: true,
        mounted: true,
      })),
    },
    runtime: {
      openOptionsPage: vi.fn(async () => {}),
      getURL: vi.fn((path: string) => path),
    },
  }

  return { storageData, changedListeners, mockBrowser }
})

vi.mock('webextension-polyfill', () => ({
  default: mocks.mockBrowser,
  storage: mocks.mockBrowser.storage,
  runtime: mocks.mockBrowser.runtime,
  tabs: mocks.mockBrowser.tabs,
}))

describe('extension pages smoke', () => {
  beforeEach(() => {
    Object.defineProperty(navigator, 'language', { value: 'zh-CN', configurable: true })
    Object.keys(mocks.storageData).forEach(key => delete mocks.storageData[key])
    mocks.changedListeners.clear()
    setLanguage('zh-CN')
    vi.clearAllMocks()
  })

  afterEach(() => {
    setLanguage('zh-CN')
    document.title = ''
    document.documentElement.lang = ''
  })

  it('renders popup status, site switch and onboarding', async () => {
    const wrapper = mount(Popup)
    await flushPromises()

    expect(wrapper.text()).toContain('Video Controller')
    expect(wrapper.text()).toContain('example.com')
    expect(wrapper.text()).toContain('发现 2 个可控制视频')
    expect(wrapper.text()).toContain('欢迎使用 Video Controller')

    const switches = wrapper.findAll('[role="switch"]')
    expect(switches.length).toBe(2)
    await switches[1].trigger('click')
    await flushPromises()
    const saved = mocks.storageData['video-controller:settings'] as { sites: Record<string, { disabled: boolean }> }
    expect(saved.sites['example.com'].disabled).toBe(true)
    wrapper.unmount()
  })

  it('renders all options sections and switches behavior tab', async () => {
    const wrapper = mount(Options)
    await flushPromises()

    expect(wrapper.text()).toContain('快捷键设置')
    expect(wrapper.text()).toContain('播放 / 暂停')

    const navButtons = wrapper.findAll('.vc-nav-item')
    expect(navButtons.length).toBe(4)
    await navButtons[1].trigger('click')
    expect(wrapper.text()).toContain('行为设置')
    expect(wrapper.text()).toContain('按站点记住播放偏好')

    await navButtons[2].trigger('click')
    expect(wrapper.text()).toContain('站点规则')
    expect(wrapper.text()).toContain('还没有禁用规则')
    await navButtons[3].trigger('click')
    expect(wrapper.text()).toContain('配置导入导出')
    wrapper.unmount()
  })

  it('keeps options state and retranslates active messages when language changes', async () => {
    const wrapper = mount(Options)
    await flushPromises()

    await wrapper.findAll('.vc-nav-item')[2].trigger('click')
    const input = wrapper.find('.vc-site-add .vc-input')
    await input.setValue('bad host!')
    await wrapper.find('.vc-site-add .vc-btn--primary').trigger('click')
    expect(wrapper.text()).toContain('域名格式不正确')

    const current = (mocks.storageData['video-controller:settings'] as Record<string, unknown> | undefined) ?? {}
    const next = {
      ...current,
      feedback: { ...(current.feedback as Record<string, unknown>), language: 'en' },
    }
    mocks.storageData['video-controller:settings'] = next
    mocks.changedListeners.forEach(listener => listener({ 'video-controller:settings': { newValue: next } }, 'local'))
    await flushPromises()

    expect(wrapper.text()).toContain('Site Rules')
    expect(wrapper.text()).toContain('Add disabled site')
    expect(wrapper.text()).toContain('Invalid domain format')
    expect((wrapper.find('.vc-site-add .vc-input').element as HTMLInputElement).value).toBe('bad host!')
    expect(document.documentElement.lang).toBe('en')
    expect(document.title).toBe('Settings')
    wrapper.unmount()
  })

  it('renders popup in English when language is set to en', async () => {
    mocks.storageData['video-controller:settings'] = {
      schemaVersion: 1,
      onboarding: { dismissed: true, lastSeenVersion: '0.7.1' },
      feedback: { language: 'en' },
    }
    const wrapper = mount(Popup)
    await flushPromises()

    expect(wrapper.text()).toContain('2 controllable videos found')
    expect(wrapper.text()).toContain('Essential shortcuts')
    expect(wrapper.text()).toContain('Fullscreen')
    expect(document.documentElement.lang).toBe('en')
    expect(document.title).toBe('Video Controller')
    wrapper.unmount()
  })
})
