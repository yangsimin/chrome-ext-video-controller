<script setup lang="ts">
/**
 * h/H: 后退
 * l/L: 前进
 * j: 减小音量
 * k: 增加音量
 * m: 静音 / 取消静音
 * z: 重置播放倍速
 * x: 减小播放倍速
 * c: 增加播放倍速
 * f: 全屏 / 退出全屏
 *  (space): 暂停
 */
import 'uno.css'
import { Toast } from '../Toast'
import type { Plugin } from '../types'
import { PausePlugin, ProgressPlugin, ScreenPlugin, SpeedPlugin, VolumePlugin } from '../plugins'

const plugins: Plugin[] = [
  new PausePlugin(),
  new SpeedPlugin(),
  new ProgressPlugin(),
  new VolumePlugin(),
  new ScreenPlugin(),
]
const TAG = 'video-controller'
const OUTLINE_CLASS = 'video-controller-video-outline'

// 独立覆盖层在 Shadow DOM 中，页面样式不会影响选中框与 toast
const overlayRoot = inject<HTMLElement | null>('overlayRoot', null)
const overlayContainer = overlayRoot ?? document.documentElement

let toast: Toast
let observer: MutationObserver | undefined
let updateTimer: ReturnType<typeof setTimeout> | undefined
let outlineEl: HTMLDivElement | undefined
let outlineVideo: HTMLVideoElement | undefined
let outlineRafId: number | undefined
let outlineRectKey = ''
let initialized = false

const videoListDisplayed = ref(false)
const videoElements = ref<HTMLVideoElement[]>([])
const videoSelectedIndex = ref(0)
const videoListRef = ref(null)

const video = computed<HTMLVideoElement | undefined>(() => videoElements.value[videoSelectedIndex.value])

if (document.readyState === 'loading')
  window.addEventListener('DOMContentLoaded', init, { once: true })
else
  init()

window.addEventListener('pagehide', (event) => {
  if (!event.persisted)
    cleanup()
})

window.addEventListener('pageshow', (event) => {
  // 从 bfcache 恢复时页面状态仍在，刷新一次视频列表即可
  if (event.persisted)
    scheduleVideoUpdate()
})

function init() {
  if (initialized)
    return
  initialized = true

  toast = new Toast(overlayContainer)
  listenVideoUpdate()
  listenKeyEvent('keyup')
  listenKeyEvent('keydown')
}

function cleanup() {
  observer?.disconnect()
  observer = undefined
  if (updateTimer !== undefined) {
    clearTimeout(updateTimer)
    updateTimer = undefined
  }
  stopVideoOutline()
}

function listenKeyEvent(type: 'keyup' | 'keydown') {
  const fnMap: Record<typeof type, keyof Plugin> = {
    keyup: 'onKeyUp',
    keydown: 'onKeyDown',
  }
  window.addEventListener(type, (event) => {
    const currentVideo = video.value
    if (!currentVideo || !shouldMapKey(event))
      return

    let ret = false
    plugins.forEach((plugin) => {
      ret ||= plugin[fnMap[type]]({
        event, video: currentVideo, toast,
      })
    })

    if (ret) {
      // 避免和网站原本的快捷键功能冲突，优先使用我们自定义的
      event.stopImmediatePropagation()
      event.preventDefault()
    }
  },
  {
    // 在事件捕获阶段执行回调
    // 这样可以保证回调的优先级，有利于后续阻止其他 handle 执行
    capture: true,
  })
}

function listenVideoUpdate() {
  observer = new MutationObserver((mutations) => {
    let hasAddedVideo = false
    let hasRemovedVideo = false

    for (const mutation of mutations) {
      mutation.addedNodes.forEach((node) => {
        if (mayContainsVideoElement(node))
          hasAddedVideo = true
      })
      mutation.removedNodes.forEach((node) => {
        if (mayContainsVideoElement(node))
          hasRemovedVideo = true
      })
    }

    if (hasAddedVideo)
      scheduleVideoUpdate(1000)
    else if (hasRemovedVideo)
      scheduleVideoUpdate()
  })

  observer.observe(document.documentElement, {
    subtree: true,
    childList: true,
  })

  scheduleVideoUpdate()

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
  videoElements.value = getAllValidVideoElements()
  if (videoSelectedIndex.value < 0 || videoSelectedIndex.value >= videoElements.value.length)
    videoSelectedIndex.value = 0

  // 当前高亮的视频已被移除时，同步清理选中框
  if (outlineVideo && !videoElements.value.includes(outlineVideo))
    stopVideoOutline()

  logInfo(videoElements.value)
  logInfo(video.value, videoSelectedIndex.value)
}

function mayContainsVideoElement(node: Node) {
  if (node.nodeType !== Node.ELEMENT_NODE)
    return false

  const element = node as Element

  // 忽略插件自己创建的选中框，避免 hover 时触发 MutationObserver 死循环
  if (element.classList.contains(OUTLINE_CLASS))
    return false

  if (element.tagName === 'VIDEO')
    return true
  if (typeof element.className === 'string' && /video/i.test(element.className))
    return true
  if (element.querySelector('video, iframe'))
    return true

  return false
}

function getAllValidVideoElements(): HTMLVideoElement[] {
  // 内容脚本会注入所有 frame，每个 frame 只负责自己的视频，避免跨域访问与重复渲染
  const elements: HTMLVideoElement[] = []

  try {
    document.querySelectorAll<HTMLVideoElement>('video').forEach((video) => {
      if (isValidVideo(video))
        elements.push(video)
    })
  }
  catch (error) {
    logInfo('Read document error.', error)
  }

  return elements
}

function isValidVideo(video: HTMLVideoElement) {
  // video.src 对 <video><source /></video> 写法取不到值，需要同时检查 currentSrc 和 <source>
  return Boolean(video.currentSrc || video.src || video.querySelector('source[src]'))
}

function shouldMapKey(event: KeyboardEvent) {
  if (event.isComposing || isEditableTarget(event))
    return false

  if (event.metaKey || event.altKey || event.ctrlKey)
    return false

  return true
}

function isEditableTarget(event: KeyboardEvent) {
  // 穿透 Shadow DOM 拿到真实事件源，避免在站点自定义编辑器里误触快捷键
  const target = event.composedPath?.()[0] ?? event.target
  if (!(target instanceof Element))
    return false

  if (target.closest('input, textarea, select'))
    return true

  return (target as HTMLElement).isContentEditable
    || Boolean(target.closest('[contenteditable=""], [contenteditable="true"]'))
}

function selectVideo(index: number) {
  const targetVideo = videoElements.value[index]
  logInfo('mouseEnter', videoElements.value, index, targetVideo)
  if (!targetVideo)
    return

  outlineVideo = targetVideo
  if (!outlineEl) {
    outlineEl = document.createElement('div')
    outlineEl.className = OUTLINE_CLASS
    Object.assign(outlineEl.style, {
      position: 'fixed',
      pointerEvents: 'none',
      border: '6px solid red',
      boxSizing: 'border-box',
      zIndex: '999999',
      display: 'none',
    })
    overlayContainer.append(outlineEl)
  }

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

function showVideoList() {
  videoListDisplayed.value = true
}

function hideVideoList() {
  videoListDisplayed.value = false
  stopVideoOutline()
}

function logInfo(message: any, ...optionalParams: any[]) {
  if (import.meta.env.DEV)
    // eslint-disable-next-line no-console
    console.log(`[${TAG}]`, message, ...optionalParams)
}
</script>

<template>
  <div
    v-if="videoElements.length"
    class="fixed right-0 bottom-0 m-20px z-100 flex items-end font-sans select-none leading-1em text-16px"
    @mouseenter="showVideoList"
    @mouseleave="hideVideoList"
  >
    <ul
      ref="videoListRef"
      class="list-none m-0 p-0 bg-white text-gray-800 rounded-lg shadow w-max h-min"
      p="x-16px y-12px"
      m="y-auto r-8px"
      transition="opacity duration-300"
      :class="videoListDisplayed ? '' : 'hidden'"
    >
      <li
        v-for="index in videoElements.length"
        :key="index"
        @mouseenter="selectVideo(index - 1)"
        @mouseleave="unselectVideo(index - 1)"
      >
        <label class="flex items-center cursor-pointer py-4px">
          <input
            v-model="videoSelectedIndex"
            class="ml-0"
            type="radio"
            :value="index - 1"
          >
          Video {{ index }}
        </label>
      </li>
    </ul>
    <button
      type="button"
      aria-label="显示视频选择列表"
      class="flex w-40px h-40px rounded-full shadow cursor-pointer border-none"
      bg="teal-600 hover:teal-700"
      @click="showVideoList"
    >
      <pixelarticons-power
        class="block m-auto text-white text-18px leading-28px"
      />
    </button>
  </div>
</template>
