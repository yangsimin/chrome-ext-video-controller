import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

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
    vi.clearAllMocks()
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
    expect(wrapper.text()).toContain('HUD 预览')

    await navButtons[2].trigger('click')
    expect(wrapper.text()).toContain('站点规则')
    expect(wrapper.text()).toContain('还没有禁用规则')
    await navButtons[3].trigger('click')
    expect(wrapper.text()).toContain('配置导入导出')
    wrapper.unmount()
  })
})
