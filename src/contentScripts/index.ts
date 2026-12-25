/* eslint-disable no-console */
import { createApp } from 'vue'
import App from './views/App.vue'
import './styles.css'
import {
  CONTENT_MESSAGE_TYPES,
  getContentApi,
  setMountHandler,
} from './bridge'
import type { ContentStatus } from './bridge'
import { containsVideoDeep, getAllValidVideoElements, nodeMayContainVideo, observeOpenShadowRoots } from './core/discovery'
import { setupApp } from '~/logic/common-setup'

let mounted = false
let cleanupDetector: (() => void) | undefined

function mountUi() {
  if (mounted)
    return
  mounted = true
  cleanupDetector?.()

  const container = document.createElement('div')
  container.id = __NAME__
  const root = document.createElement('div')
  // 独立于 Vue 应用的覆盖层容器，承载选中框与 toast，避免污染页面 DOM
  const overlayRoot = document.createElement('div')
  const styleEl = document.createElement('link')
  const shadowDOM = container.attachShadow?.({ mode: __DEV__ ? 'open' : 'closed' }) || container
  styleEl.setAttribute('rel', 'stylesheet')
  styleEl.setAttribute('href', browser.runtime.getURL('dist/contentScripts/style.css'))
  shadowDOM.appendChild(styleEl)
  shadowDOM.appendChild(root)
  shadowDOM.appendChild(overlayRoot)
  const mountParent = document.body ?? document.documentElement
  mountParent.appendChild(container)

  const app = createApp(App)
  setupApp(app, 'content-script')
  app.provide('overlayRoot', overlayRoot)
  app.mount(root)
}

function setupVideoDetector() {
  if (mounted)
    return
  if (containsVideoDeep(document)) {
    mountUi()
    return
  }

  const observedTargets = new WeakSet<Node>()
  const observer = new MutationObserver((mutations) => {
    if (mounted)
      return
    let foundVideo = false
    for (const mutation of mutations) {
      mutation.addedNodes.forEach((node) => {
        if (nodeMayContainVideo(node))
          foundVideo = true
        if (node instanceof Element && node.shadowRoot)
          observeOpenShadowRoots(observer, node, observedTargets)
      })
    }
    if (foundVideo) {
      cleanupDetector?.()
      mountUi()
    }
  })

  if (document.documentElement) {
    observedTargets.add(document.documentElement)
    observer.observe(document.documentElement, { subtree: true, childList: true })
  }
  observeOpenShadowRoots(observer, document, observedTargets)
  cleanupDetector = () => {
    observer.disconnect()
    cleanupDetector = undefined
  }
}

function fallbackStatus(): ContentStatus {
  return {
    videoCount: getAllValidVideoElements().length,
    selectedIndex: 0,
    siteDisabled: false,
    tempDisabled: false,
    globalEnabled: true,
    mounted: false,
  }
}

browser.runtime.onMessage.addListener((message: unknown) => {
  if (!message || typeof message !== 'object')
    return

  const type = (message as { type?: string }).type
  if (type === CONTENT_MESSAGE_TYPES.getStatus) {
    const api = getContentApi()
    if (api)
      return Promise.resolve(api.getStatus())
    if (getAllValidVideoElements().length > 0) {
      mountUi()
      const mountedApi = getContentApi()
      if (mountedApi)
        return Promise.resolve(mountedApi.getStatus())
    }
    return Promise.resolve(fallbackStatus())
  }

  if (type === CONTENT_MESSAGE_TYPES.showHelp) {
    mountUi()
    return Promise.resolve().then(() => {
      const api = getContentApi()
      if (api) {
        api.openHelp()
        return { ok: true }
      }
      return { ok: false }
    })
  }
})

setMountHandler(mountUi)
setupVideoDetector()

if (__DEV__)
  console.info('[video-controller] content script loaded')
