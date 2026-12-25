/* eslint-disable no-console */
import { createApp } from 'vue'
import App from './views/App.vue'
import { setupApp } from '~/logic/common-setup'

// Firefox `browser.tabs.executeScript()` requires scripts return a primitive value
(() => {
  console.info('[vitesse-webext] Hello world from content script')

  // mount component to context window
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
})()
