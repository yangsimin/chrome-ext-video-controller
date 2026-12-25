<script setup lang="ts">
import { computed, inject, onBeforeUnmount, ref, watch } from 'vue'
import { Toast } from '../Toast'
import HelpPanel from '../components/HelpPanel.vue'
import type { ActionRuntime, FullscreenResult } from '../core/actions'
import { NON_REPEATABLE_ACTIONS, clearABLoopState, executeAction, formatTimestamp, getABLoopState, handleABTimeUpdate } from '../core/actions'
import {
  collectOpenShadowRoots,
  getAllValidVideoElements,
  nodeMayContainVideo,
  observeOpenShadowRoots,
} from '../core/discovery'
import { registerContentApi, setContentApi } from '../bridge'
import type { Settings, SitePreference } from '~/shared/settings'
import { createDefaultSettings, isSiteDisabled } from '~/shared/settings'
import { loadSettings, mutateSettings, subscribeSettings } from '~/shared/storage'
import type { ActionId } from '~/shared/shortcuts'
import { formatKeyToken, getKeyToken } from '~/shared/shortcuts'
import { locale, setLanguage, t } from '~/shared/i18n'

const TAG = 'video-controller'
const OUTLINE_CLASS = 'video-controller-video-outline'
const PREFIX_TIMEOUT = 1500

const overlayRoot = inject<HTMLElement | null>('overlayRoot', null)
const overlayContainer = overlayRoot ?? document.documentElement
const hostname = location.hostname.toLowerCase()

const settings = ref<Settings>(createDefaultSettings())
const settingsLoaded = ref(false)
const videoElements = ref<HTMLVideoElement[]>([])
const videoSelectedIndex = ref(0)
const tempDisabled = ref(false)
const helpOpen = ref(false)
const hudHovered = ref(false)
const listClosedByClick = ref(false)
const listPinned = ref(false)
const isDragging = ref(false)
const dragPos = ref<{ right: number; bottom: number } | null>(null)
const loopTick = ref(0)

const video = computed<HTMLVideoElement | undefined>(() => videoElements.value[videoSelectedIndex.value])
const loopBadge = computed(() => (loopTick.value >= 0 ? computeLoopBadge() : ''))

function computeLoopBadge() {
  const current = video.value
  if (!current)
    return ''
  const state = getABLoopState(current)
  if (state && state.a !== null && state.b !== null)
    return `A-B ${formatTimestamp(state.a)}–${formatTimestamp(state.b)}`
  return current.loop ? t('hud.loop') : ''
}
const siteDisabled = computed(() => isSiteDisabled(settings.value, hostname))
const active = computed(() => settingsLoaded.value && settings.value.enabled && !siteDisabled.value)
const hudVisible = computed(() => active.value && !tempDisabled.value && videoElements.value.length > 0)
const hudPosition = computed(() => dragPos.value ?? settings.value.feedback.hudPosition ?? { right: 20, bottom: 20 })
const hudStyle = computed(() => ({
  right: `${hudPosition.value.right}px`,
  bottom: `${hudPosition.value.bottom}px`,
}))
const listVisible = computed(() => listPinned.value || (hudHovered.value && !listClosedByClick.value))

let toast: Toast
let observer: MutationObserver | undefined
let updateTimer: ReturnType<typeof setTimeout> | undefined
let unsubscribeSettings: (() => void) | undefined
let initialized = false

let outlineEl: HTMLDivElement | undefined
let outlineVideo: HTMLVideoElement | undefined
let outlineRafId: number | undefined
let outlineRectKey = ''

let prefixArmed = false
let prefixTimer: ReturnType<typeof setTimeout> | undefined

const observedTargets = new WeakSet<Node>()
const preferenceAppliedVideos = new WeakSet<HTMLVideoElement>()
const videoHooked = new WeakSet<HTMLVideoElement>()
const cueSheets = new Map<Document | ShadowRoot, CSSStyleSheet>()
let lastCueCss = ''

let hostEl: HTMLElement | null = null
let hostHome: Node | null = null

interface AdaptedFullscreen {
  container: HTMLElement
  video: HTMLVideoElement
  containerStyle: string | null
  videoStyle: string | null
}
let adaptedFullscreen: AdaptedFullscreen | null = null
let fullscreenControlsFallback: { video: HTMLVideoElement; hadControls: boolean } | null = null

interface DragState {
  pointerId: number
  startX: number
  startY: number
  startRight: number
  startBottom: number
  moved: boolean
}
let dragState: DragState | null = null
let suppressNextClick = false

window.addEventListener('pagehide', (event) => {
  if (!event.persisted)
    cleanup()
})

window.addEventListener('pageshow', (event) => {
  if (event.persisted)
    scheduleVideoUpdate()
})

onBeforeUnmount(() => {
  cleanup()
})

watch(listVisible, (visible) => {
  if (!visible)
    stopVideoOutline()
})

watch(video, (next, previous) => {
  if (previous && previous !== next) {
    if (previous.loop)
      previous.loop = false
    clearABLoopState(previous)
  }
  loopTick.value += 1
})

let preferenceSaveTimer: ReturnType<typeof setTimeout> | undefined

function init() {
  if (initialized)
    return
  initialized = true

  hostEl = document.getElementById(__NAME__)
  hostHome = hostEl?.parentNode ?? null

  toast = new Toast(overlayContainer)
  bindVideoObserver()
  bindKeyboard()
  bindFullscreen()
  bindDocumentInteractions()

  registerContentApi({
    getStatus,
    openHelp,
  })

  loadSettings().then((loaded) => {
    settingsLoaded.value = true
    applySettings(loaded)
  })
  unsubscribeSettings = subscribeSettings((next) => {
    settingsLoaded.value = true
    applySettings(next)
  })
}

function cleanup() {
  observer?.disconnect()
  observer = undefined
  if (updateTimer !== undefined) {
    clearTimeout(updateTimer)
    updateTimer = undefined
  }
  if (preferenceSaveTimer !== undefined) {
    clearTimeout(preferenceSaveTimer)
    preferenceSaveTimer = undefined
  }
  clearPrefixTimer()
  stopVideoOutline()
  unsubscribeSettings?.()
  unsubscribeSettings = undefined
  setContentApi(null)
  restoreFullscreenHost()
  restoreAdaptedStyles()
  if (fullscreenControlsFallback) {
    fullscreenControlsFallback.video.controls = fullscreenControlsFallback.hadControls
    fullscreenControlsFallback = null
  }
}

function applySettings(next: Settings) {
  settings.value = next
  setLanguage(next.feedback.language)

  if (!next.enabled || isSiteDisabled(next, hostname)) {
    helpOpen.value = false
    listPinned.value = false
    listClosedByClick.value = true
    stopVideoOutline()
    disarmPrefix()
  }
  if (!next.feedback.outlineEnabled)
    stopVideoOutline()

  if (outlineEl)
    outlineEl.style.borderColor = next.feedback.outlineColor

  applyRememberedPreferences(next)
  applyCueStyles(next)
}

function getStatus() {
  return {
    videoCount: videoElements.value.length,
    selectedIndex: videoSelectedIndex.value,
    siteDisabled: siteDisabled.value,
    tempDisabled: tempDisabled.value,
    globalEnabled: settings.value.enabled,
    mounted: true,
  }
}

function bindKeyboard() {
  window.addEventListener('keydown', onKeyDown, { capture: true })
  window.addEventListener('keyup', onKeyUp, { capture: true })
}

function consumeEvent(event: KeyboardEvent) {
  event.stopImmediatePropagation()
  event.preventDefault()
}

function onKeyDown(event: KeyboardEvent) {
  if (helpOpen.value) {
    if (event.key === 'Escape')
      closeHelp()
    if (event.key !== 'Tab')
      consumeEvent(event)
    return
  }

  if (!settingsLoaded.value || event.isComposing)
    return

  const token = getKeyToken(event)
  if (!token)
    return

  const currentSettings = settings.value
  if (!currentSettings.enabled || isSiteDisabled(currentSettings, hostname))
    return
  if (isEditableEvent(event))
    return

  if (prefixArmed) {
    consumeEvent(event)
    disarmPrefix()
    if (event.key === 'Escape')
      return
    const action = findActionByToken(token, currentSettings.shortcuts)
    if (!action)
      return
    if (action === 'toggleTempDisable') {
      if (!event.repeat)
        runAction(action, token)
      return
    }
    if (tempDisabled.value)
      return
    if (!event.repeat || !NON_REPEATABLE_ACTIONS.has(action))
      runAction(action, token)
    return
  }

  const prefixMode = currentSettings.behavior.prefixMode
  if (prefixMode && token === currentSettings.behavior.prefixKey) {
    consumeEvent(event)
    if (!event.repeat)
      armPrefix(currentSettings)
    return
  }
  if (prefixMode)
    return

  const action = findActionByToken(token, currentSettings.shortcuts)
  if (!action)
    return

  if (action === 'toggleTempDisable') {
    consumeEvent(event)
    if (!event.repeat)
      runAction(action, token)
    return
  }

  if (tempDisabled.value)
    return

  consumeEvent(event)

  if (action === 'help') {
    if (!event.repeat)
      toggleHelp()
    return
  }

  if (!video.value)
    return

  if (event.repeat && NON_REPEATABLE_ACTIONS.has(action))
    return

  runAction(action, token)
}

function onKeyUp(event: KeyboardEvent) {
  if (helpOpen.value || !settingsLoaded.value)
    return
  const token = getKeyToken(event)
  if (!token)
    return
  const currentSettings = settings.value
  if (!currentSettings.enabled || isSiteDisabled(currentSettings, hostname))
    return
  if (isEditableEvent(event))
    return
  if (currentSettings.behavior.prefixMode)
    return
  if (!video.value || tempDisabled.value)
    return
  if (token === currentSettings.shortcuts.playPause) {
    event.stopImmediatePropagation()
    event.preventDefault()
  }
}

function isEditableEvent(event: KeyboardEvent) {
  const path = event.composedPath?.() ?? []
  const origin = path[0] ?? event.target

  if (path.some(node => node instanceof HTMLElement && node.id === __NAME__))
    return true

  if (!(origin instanceof Element))
    return false

  if (origin.closest('input, textarea, select'))
    return true

  return (origin as HTMLElement).isContentEditable
    || Boolean(origin.closest('[contenteditable=""], [contenteditable="true"]'))
}

function findActionByToken(token: string, shortcuts: Settings['shortcuts']): ActionId | null {
  for (const key of Object.keys(shortcuts) as ActionId[]) {
    if (shortcuts[key] === token)
      return key
  }
  return null
}

function armPrefix(currentSettings: Settings) {
  prefixArmed = true
  clearPrefixTimer()
  prefixTimer = setTimeout(() => {
    prefixArmed = false
    prefixTimer = undefined
  }, PREFIX_TIMEOUT)
  showToast(
    t('toast.prefixArmed'),
    formatKeyToken(currentSettings.behavior.prefixKey, locale.value),
  )
}

function disarmPrefix() {
  prefixArmed = false
  clearPrefixTimer()
}

function clearPrefixTimer() {
  if (prefixTimer !== undefined) {
    clearTimeout(prefixTimer)
    prefixTimer = undefined
  }
}

function showToast(text: string, key?: string) {
  if (!toast)
    return
  const feedback = settings.value.feedback
  toast.show(text, {
    key,
    duration: feedback.toastDuration,
    enabled: feedback.toastEnabled,
    position: feedback.toastPosition,
  })
}

function runAction(action: ActionId, token: string) {
  const currentVideo = video.value
  if (!currentVideo && action !== 'help' && action !== 'toggleTempDisable')
    return

  const runtime: ActionRuntime = {
    video: currentVideo as HTMLVideoElement,
    settings: settings.value,
    toast,
    notify: (text: string) => {
      showToast(text, formatKeyToken(token, locale.value))
    },
    getVideos: () => videoElements.value,
    selectedIndex: videoSelectedIndex.value,
    selectIndex: (index: number) => selectVideoIndex(index),
    tempDisabled: tempDisabled.value,
    setTempDisabled: (value: boolean) => {
      tempDisabled.value = value
      if (value) {
        listPinned.value = false
        listClosedByClick.value = true
        helpOpen.value = false
        stopVideoOutline()
        disarmPrefix()
      }
    },
    toggleHelp: () => toggleHelp(),
    toggleFullscreen: (videoEl: HTMLVideoElement) => toggleFullscreen(videoEl),
    saveSitePreference: () => saveCurrentSitePreference(),
    getActionKeyLabel: (id: ActionId) => formatKeyToken(settings.value.shortcuts[id], locale.value),
    notifyStateChange: () => {
      loopTick.value += 1
    },
  }

  executeAction(action, runtime).catch(() => {})
}

function selectVideoIndex(index: number) {
  if (!videoElements.value.length)
    return
  const normalized = ((index % videoElements.value.length) + videoElements.value.length) % videoElements.value.length
  videoSelectedIndex.value = normalized
}

function toggleHelp() {
  if (helpOpen.value)
    closeHelp()
  else
    openHelp()
}

function openHelp() {
  helpOpen.value = true
  listPinned.value = false
  listClosedByClick.value = true
  stopVideoOutline()
}

function closeHelp() {
  helpOpen.value = false
}

/* ---------------- video discovery & updates ---------------- */

function bindVideoObserver() {
  observer = new MutationObserver((mutations) => {
    let hasAddedVideo = false
    let hasRemovedVideo = false
    let hasSrcChanged = false

    for (const mutation of mutations) {
      if (mutation.type === 'attributes') {
        const targetName = mutation.target.nodeName
        if (targetName === 'VIDEO' || targetName === 'SOURCE')
          hasSrcChanged = true
        continue
      }
      mutation.addedNodes.forEach((node) => {
        if (nodeMayContainVideo(node))
          hasAddedVideo = true
      })
      mutation.removedNodes.forEach((node) => {
        if (nodeMayContainVideo(node))
          hasRemovedVideo = true
      })
    }

    if (hasAddedVideo)
      scheduleVideoUpdate(1000)
    else if (hasRemovedVideo || hasSrcChanged)
      scheduleVideoUpdate()
  })

  if (document.documentElement) {
    observedTargets.add(document.documentElement)
    observer.observe(document.documentElement, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['src'],
    })
  }
  observeOpenShadowRoots(observer, document, observedTargets)
  refreshVideoElements()

  window.addEventListener('hashchange', () => scheduleVideoUpdate())
}

function scheduleVideoUpdate(delay = 0) {
  if (updateTimer !== undefined)
    clearTimeout(updateTimer)
  updateTimer = setTimeout(() => {
    updateTimer = undefined
    refreshVideoElements()
  }, delay)
}

function refreshVideoElements() {
  const previous = videoElements.value[videoSelectedIndex.value]
  const videos = getAllValidVideoElements()
  videoElements.value = videos

  let nextIndex = previous ? videos.indexOf(previous) : -1
  if (nextIndex < 0) {
    const playingIndex = videos.findIndex(item => !item.paused && !item.ended)
    nextIndex = playingIndex >= 0 ? playingIndex : 0
  }
  if (nextIndex >= videos.length)
    nextIndex = 0
  if (nextIndex < 0)
    nextIndex = 0
  videoSelectedIndex.value = nextIndex

  if (observer)
    observeOpenShadowRoots(observer, document, observedTargets)

  attachVideoHooks(videos)
  applyRememberedPreferences(settings.value, videos)
  applyCueStyles(settings.value)

  if (outlineVideo && !videos.includes(outlineVideo))
    stopVideoOutline()

  logInfo(videos)
  logInfo(video.value, videoSelectedIndex.value)
}

function attachVideoHooks(videos: HTMLVideoElement[]) {
  for (const item of videos) {
    if (videoHooked.has(item))
      continue
    videoHooked.add(item)
    item.addEventListener('timeupdate', () => handleABTimeUpdate(item))
    item.addEventListener('emptied', () => {
      clearABLoopState(item)
      if (item === video.value)
        loopTick.value += 1
    })
    item.addEventListener('ratechange', () => schedulePreferenceSaveFromVideo(item))
    item.addEventListener('volumechange', () => schedulePreferenceSaveFromVideo(item))
  }
}

function bindDocumentInteractions() {
  const preferVideo = (target: EventTarget | null) => {
    if (!(target instanceof HTMLVideoElement))
      return
    const index = videoElements.value.indexOf(target)
    if (index >= 0 && index !== videoSelectedIndex.value)
      videoSelectedIndex.value = index
  }

  document.addEventListener('play', (event) => {
    preferVideo(event.target)
  }, true)

  document.addEventListener('click', (event) => {
    const path = event.composedPath?.() ?? [event.target]
    for (const node of path) {
      if (node instanceof HTMLVideoElement) {
        preferVideo(node)
        return
      }
      if (node instanceof Element) {
        const candidates = node.querySelectorAll('video')
        if (candidates.length === 1) {
          preferVideo(candidates[0])
          return
        }
        if (candidates.length > 1)
          break
      }
    }
  }, true)
}

/* ---------------- site preference memory ---------------- */

function applyRememberedPreferences(currentSettings: Settings, videos: HTMLVideoElement[] = videoElements.value) {
  if (!currentSettings.behavior.rememberSitePreferences)
    return
  const pref = currentSettings.sitePreferences[hostname]
  if (!pref)
    return
  for (const item of videos) {
    if (preferenceAppliedVideos.has(item))
      continue
    if (applyPreferenceToVideo(item, pref))
      preferenceAppliedVideos.add(item)
  }
}

function applyPreferenceToVideo(item: HTMLVideoElement, pref: SitePreference): boolean {
  try {
    if (pref.playbackRate >= 0.1 && pref.playbackRate <= 16)
      item.playbackRate = pref.playbackRate
    if (pref.volume >= 0 && pref.volume <= 1)
      item.volume = pref.volume
    item.muted = pref.muted
    return true
  }
  catch {
    return false
  }
}

function preferenceFromVideo(item: HTMLVideoElement): SitePreference {
  return {
    playbackRate: Number(item.playbackRate.toFixed(2)),
    volume: Number(item.volume.toFixed(2)),
    muted: item.muted,
    updatedAt: Date.now(),
  }
}

function commitSitePreference(preference: SitePreference) {
  videoElements.value.forEach(item => preferenceAppliedVideos.add(item))
  mutateSettings((draft) => {
    draft.sitePreferences[hostname] = preference
  }).catch(() => {})
}

function schedulePreferenceSaveFromVideo(item: HTMLVideoElement) {
  if (!settings.value.behavior.rememberSitePreferences)
    return
  if (preferenceSaveTimer !== undefined)
    clearTimeout(preferenceSaveTimer)
  preferenceSaveTimer = setTimeout(() => {
    preferenceSaveTimer = undefined
    const existing = settings.value.sitePreferences[hostname]
    const next = preferenceFromVideo(item)
    if (existing
      && existing.playbackRate === next.playbackRate
      && existing.volume === next.volume
      && existing.muted === next.muted)
      return

    commitSitePreference(next)
  }, 350)
}

function saveCurrentSitePreference() {
  const currentSettings = settings.value
  if (!currentSettings.behavior.rememberSitePreferences)
    return
  const currentVideo = video.value
  if (!currentVideo)
    return
  commitSitePreference(preferenceFromVideo(currentVideo))
}

/* ---------------- subtitle cue styling ---------------- */

function hexToRgba(hex: string, alpha: number) {
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex)
  if (!match)
    return `rgba(0, 0, 0, ${alpha})`
  const r = Number.parseInt(match[1], 16)
  const g = Number.parseInt(match[2], 16)
  const b = Number.parseInt(match[3], 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

function applyCueStyles(currentSettings: Settings) {
  const feedback = currentSettings.feedback
  const css = `video::cue {
  font-size: ${feedback.subtitleFontSize}px;
  color: ${feedback.subtitleColor};
  background-color: ${hexToRgba(feedback.subtitleBackground, feedback.subtitleBackgroundOpacity)};
  font-family: Inter, "PingFang SC", "Microsoft YaHei", sans-serif;
}`
  const roots: Array<Document | ShadowRoot> = [document, ...collectOpenShadowRoots(document)]
  const cssChanged = css !== lastCueCss
  lastCueCss = css

  for (const root of roots) {
    try {
      let sheet = cueSheets.get(root)
      if (!sheet) {
        if (typeof CSSStyleSheet === 'undefined')
          continue
        sheet = new CSSStyleSheet()
        const styleRoot = root as unknown as { adoptedStyleSheets?: CSSStyleSheet[] }
        if (!styleRoot.adoptedStyleSheets)
          continue
        styleRoot.adoptedStyleSheets = [...styleRoot.adoptedStyleSheets, sheet]
        cueSheets.set(root, sheet)
        sheet.replaceSync(css)
      }
      else if (cssChanged) {
        sheet.replaceSync(css)
      }
    }
    catch {
      // 某些页面禁用 constructable stylesheets 时静默降级
    }
  }
}

/* ---------------- outline ---------------- */

function selectVideo(index: number) {
  const targetVideo = videoElements.value[index]
  logInfo('mouseEnter', videoElements.value, index, targetVideo)
  if (!targetVideo)
    return
  if (!settings.value.feedback.outlineEnabled) {
    stopVideoOutline()
    return
  }

  outlineVideo = targetVideo
  if (!outlineEl) {
    outlineEl = document.createElement('div')
    outlineEl.className = OUTLINE_CLASS
    Object.assign(outlineEl.style, {
      position: 'fixed',
      pointerEvents: 'none',
      boxSizing: 'border-box',
      zIndex: '2147483645',
      display: 'none',
    })
    overlayContainer.append(outlineEl)
  }
  outlineEl.style.borderColor = settings.value.feedback.outlineColor

  updateVideoOutline()
  startVideoOutlineLoop()
}

function unselectVideo(index: number) {
  const targetVideo = videoElements.value[index]
  logInfo('mouseLeave', videoElements.value, index, targetVideo)
  stopVideoOutline()
}

function updateVideoOutline() {
  if (!outlineEl || !outlineVideo)
    return

  const rect = outlineVideo.getBoundingClientRect()
  if (!outlineVideo.isConnected || rect.width <= 0 || rect.height <= 0) {
    if (outlineEl.style.display !== 'none') {
      outlineEl.style.display = 'none'
      outlineRectKey = ''
    }
    return
  }

  const rectKey = `${rect.left},${rect.top},${rect.width},${rect.height}`
  if (rectKey === outlineRectKey)
    return
  outlineRectKey = rectKey

  Object.assign(outlineEl.style, {
    display: 'block',
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
  })
}

function startVideoOutlineLoop() {
  if (outlineRafId !== undefined)
    return

  const tick = () => {
    updateVideoOutline()
    outlineRafId = requestAnimationFrame(tick)
  }
  outlineRafId = requestAnimationFrame(tick)
}

function stopVideoOutline() {
  if (outlineRafId !== undefined) {
    cancelAnimationFrame(outlineRafId)
    outlineRafId = undefined
  }
  outlineVideo = undefined
  outlineRectKey = ''
  outlineEl?.remove()
  outlineEl = undefined
}

/* ---------------- HUD interactions ---------------- */

function onHudPointerEnter(event: PointerEvent) {
  if (event.pointerType !== 'mouse')
    return
  hudHovered.value = true
  listClosedByClick.value = false
}

function onHudPointerLeave(event: PointerEvent) {
  if (event.pointerType !== 'mouse')
    return
  hudHovered.value = false
  listClosedByClick.value = false
  listPinned.value = false
  stopVideoOutline()
}

function onDockClick() {
  if (suppressNextClick) {
    suppressNextClick = false
    return
  }
  if (listVisible.value) {
    listPinned.value = false
    if (hudHovered.value)
      listClosedByClick.value = true
  }
  else {
    listClosedByClick.value = false
    if (!hudHovered.value)
      listPinned.value = true
  }
}

function onDockPointerDown(event: PointerEvent) {
  if (event.pointerType === 'mouse' && event.button !== 0)
    return
  const target = event.currentTarget as HTMLElement
  const pos = hudPosition.value
  suppressNextClick = false
  dragState = {
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    startRight: pos.right,
    startBottom: pos.bottom,
    moved: false,
  }
  target.setPointerCapture?.(event.pointerId)
  window.addEventListener('pointermove', onDockPointerMove)
  window.addEventListener('pointerup', onDockPointerUp)
  window.addEventListener('pointercancel', onDockPointerUp)
}

function onDockPointerMove(event: PointerEvent) {
  if (!dragState || event.pointerId !== dragState.pointerId)
    return
  const dx = event.clientX - dragState.startX
  const dy = event.clientY - dragState.startY
  if (!dragState.moved && Math.hypot(dx, dy) < 4)
    return
  dragState.moved = true
  isDragging.value = true
  const maxRight = Math.max(8, window.innerWidth - 40 - 8)
  const maxBottom = Math.max(8, window.innerHeight - 40 - 8)
  const right = Math.min(Math.max(dragState.startRight - dx, 8), maxRight)
  const bottom = Math.min(Math.max(dragState.startBottom - dy, 8), maxBottom)
  dragPos.value = { right: Math.round(right), bottom: Math.round(bottom) }
}

function onDockPointerUp(event: PointerEvent) {
  if (!dragState || event.pointerId !== dragState.pointerId)
    return
  const state = dragState
  dragState = null
  isDragging.value = false
  window.removeEventListener('pointermove', onDockPointerMove)
  window.removeEventListener('pointerup', onDockPointerUp)
  window.removeEventListener('pointercancel', onDockPointerUp)

  if (!state.moved)
    return

  suppressNextClick = true
  const nextPos = dragPos.value ?? {
    right: state.startRight,
    bottom: state.startBottom,
  }
  settings.value = {
    ...settings.value,
    feedback: { ...settings.value.feedback, hudPosition: nextPos },
  }
  dragPos.value = null
  mutateSettings((draft) => {
    draft.feedback.hudPosition = nextPos
  }).catch(() => {})
}

/* ---------------- fullscreen & overlay ---------------- */

function applyAdaptedContainerStyles(container: HTMLElement, videoEl: HTMLVideoElement) {
  Object.assign(container.style, {
    width: '100vw',
    height: '100vh',
    maxWidth: 'none',
    maxHeight: 'none',
    margin: '0',
    padding: '0',
    background: '#000',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  })
  Object.assign(videoEl.style, {
    width: '100%',
    height: '100%',
    maxWidth: '100vw',
    maxHeight: '100vh',
    objectFit: 'contain',
    margin: 'auto',
  })
}

function restoreAdaptedStyles() {
  if (!adaptedFullscreen)
    return
  const { container, video: adaptedVideo, containerStyle, videoStyle } = adaptedFullscreen
  if (containerStyle === null)
    container.removeAttribute('style')
  else
    container.setAttribute('style', containerStyle)
  if (videoStyle === null)
    adaptedVideo.removeAttribute('style')
  else
    adaptedVideo.setAttribute('style', videoStyle)
  adaptedFullscreen = null
}

function restoreFullscreenHost() {
  if (hostEl && hostHome && hostEl.parentNode !== hostHome)
    hostHome.appendChild(hostEl)
}

async function toggleFullscreen(videoEl: HTMLVideoElement): Promise<FullscreenResult> {
  if (document.fullscreenElement) {
    await document.exitFullscreen()
    return 'exited'
  }

  const container = videoEl.parentElement
  if (container && container !== document.body && container !== document.documentElement) {
    adaptedFullscreen = {
      container,
      video: videoEl,
      containerStyle: container.getAttribute('style'),
      videoStyle: videoEl.getAttribute('style'),
    }
    applyAdaptedContainerStyles(container, videoEl)
    try {
      if (typeof container.requestFullscreen === 'function') {
        await container.requestFullscreen()
        return 'entered'
      }
    }
    catch {
      restoreAdaptedStyles()
    }
    restoreAdaptedStyles()
  }

  if (typeof videoEl.requestFullscreen === 'function') {
    await videoEl.requestFullscreen()
    return 'entered'
  }

  return 'unsupported'
}

function bindFullscreen() {
  document.addEventListener('fullscreenchange', onFullscreenChange)
}

function onFullscreenChange() {
  const fsEl = document.fullscreenElement
  const currentVideo = video.value

  if (!fsEl) {
    restoreAdaptedStyles()
    restoreFullscreenHost()
    if (fullscreenControlsFallback) {
      fullscreenControlsFallback.video.controls = fullscreenControlsFallback.hadControls
      fullscreenControlsFallback = null
    }
    return
  }

  if (fsEl instanceof HTMLVideoElement) {
    restoreFullscreenHost()
    if (!fullscreenControlsFallback) {
      const hadControls = fsEl.controls
      if (!hadControls)
        fsEl.controls = true
      fullscreenControlsFallback = { video: fsEl, hadControls }
    }
    return
  }

  if (currentVideo && fsEl.contains(currentVideo) && hostEl && hostHome) {
    if (hostEl.parentElement !== fsEl)
      fsEl.appendChild(hostEl)
  }
  else {
    restoreFullscreenHost()
  }
}

function logInfo(message: any, ...optionalParams: any[]) {
  if (import.meta.env.DEV)
    // eslint-disable-next-line no-console
    console.log(`[${TAG}]`, message, ...optionalParams)
}

if (document.readyState === 'loading')
  window.addEventListener('DOMContentLoaded', init, { once: true })
else
  init()
</script>

<template>
  <div
    v-if="hudVisible"
    class="vc-hud"
    :style="hudStyle"
    @pointerenter="onHudPointerEnter"
    @pointerleave="onHudPointerLeave"
  >
    <ul
      v-show="listVisible"
      class="vc-video-list"
      role="listbox"
      :aria-label="t('hud.listTitle')"
    >
      <li class="vc-video-list__head" role="presentation">
        <span class="vc-video-list__title">{{ t('hud.listTitle') }} · {{ videoElements.length }}</span>
        <button
          type="button"
          class="vc-video-list__help"
          @click.stop="openHelp"
        >
          {{ t('help.title') }}
          <kbd>{{ formatKeyToken(settings.shortcuts.help, locale) }}</kbd>
        </button>
      </li>
      <li
        v-for="(_, index) in videoElements"
        :key="index"
        class="vc-video-list__item"
        :class="{ 'vc-video-list__item--active': index === videoSelectedIndex }"
        role="option"
        :aria-selected="index === videoSelectedIndex"
        @mouseenter="selectVideo(index)"
        @mouseleave="unselectVideo(index)"
      >
        <label class="vc-video-list__label">
          <input
            v-model="videoSelectedIndex"
            class="vc-video-list__radio"
            type="radio"
            name="vc-video-select"
            :value="index"
            :aria-label="t('hud.videoItem', { index: index + 1 })"
          >
          <span class="vc-video-list__index">{{ String(index + 1).padStart(2, '0') }}</span>
          <span class="vc-video-list__name">{{ t('hud.videoItem', { index: index + 1 }) }}</span>
          <span class="vc-video-list__tally" aria-hidden="true" />
        </label>
      </li>
    </ul>
    <div class="vc-hud__dock-wrap">
      <span v-if="loopBadge" class="vc-loop-badge">{{ loopBadge }}</span>
      <button
        type="button"
        class="vc-dock"
        :class="{ 'vc-dock--dragging': isDragging }"
        :aria-label="t('hud.showList')"
        :title="t('hud.dragHint')"
        @pointerdown="onDockPointerDown"
        @click="onDockClick"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="3" y="4.5" width="18" height="12.5" rx="2.5" />
          <path d="M8.5 20h7M12 17v3" />
          <path d="M10.2 8.4v4.2l3.8-2.1z" fill="currentColor" stroke="none" />
        </svg>
        <span class="vc-dock__tally" aria-hidden="true" />
        <span v-if="videoElements.length > 1" class="vc-dock__count">{{ videoElements.length }}</span>
      </button>
    </div>
  </div>

  <HelpPanel
    v-if="helpOpen"
    :settings="settings"
    @close="closeHelp"
  />
</template>
