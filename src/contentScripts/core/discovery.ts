export function isValidVideo(video: HTMLVideoElement): boolean {
  // video.src 对 <video><source /></video> 写法取不到值，需要同时检查 currentSrc 和 <source>
  return Boolean(video.currentSrc || video.src || video.querySelector('source[src]'))
}

/** 收集文档中所有开放的 Shadow Root（closed shadow root 无法访问） */
export function collectOpenShadowRoots(root: Document | ShadowRoot = document): ShadowRoot[] {
  const result: ShadowRoot[] = []

  const visit = (parent: Document | ShadowRoot | Element) => {
    parent.querySelectorAll('*').forEach((element) => {
      const shadowRoot = (element as HTMLElement).shadowRoot
      if (shadowRoot) {
        result.push(shadowRoot)
        visit(shadowRoot)
      }
    })
  }

  visit(root)
  return result
}

/** 发现当前文档以及开放 Shadow DOM 中的全部有效视频 */
export function getAllValidVideoElements(doc: Document = document): HTMLVideoElement[] {
  if (typeof document === 'undefined')
    return []
  const videos: HTMLVideoElement[] = []
  const seen = new Set<HTMLVideoElement>()
  const roots: Array<Document | ShadowRoot> = [doc, ...collectOpenShadowRoots(doc)]

  for (const root of roots) {
    root.querySelectorAll<HTMLVideoElement>('video').forEach((video) => {
      if (!seen.has(video) && isValidVideo(video)) {
        seen.add(video)
        videos.push(video)
      }
    })
  }

  return videos
}

/** 节点自身或其后代（包括开放 Shadow DOM）是否包含 video */
export function containsVideoDeep(node: Document | ShadowRoot | Element): boolean {
  if (node.nodeType === 1) {
    const element = node as Element
    if (element.tagName === 'VIDEO')
      return true
    const ownShadow = (element as HTMLElement).shadowRoot
    if (ownShadow && containsVideoDeep(ownShadow))
      return true
  }
  if (node.querySelector('video'))
    return true
  const elements = node.querySelectorAll('*')
  for (let i = 0; i < elements.length; i++) {
    const shadowRoot = (elements[i] as HTMLElement).shadowRoot
    if (shadowRoot && containsVideoDeep(shadowRoot))
      return true
  }
  return false
}

export function nodeMayContainVideo(node: Node): boolean {
  if (node.nodeType !== 1)
    return false
  return containsVideoDeep(node as Element)
}

/** 从已有 observer 中遍历并监听开放 shadow root；返回是否发现视频 */
export function observeOpenShadowRoots(
  observer: MutationObserver,
  root: Document | ShadowRoot | Element,
  observedTargets: WeakSet<Node>,
): boolean {
  let foundVideo = root instanceof Element && root.tagName === 'VIDEO'
  const targets: Node[] = []

  root.querySelectorAll('*').forEach((element) => {
    const shadowRoot = (element as HTMLElement).shadowRoot
    if (shadowRoot) {
      targets.push(shadowRoot)
      if (containsVideoDeep(shadowRoot))
        foundVideo = true
    }
  })

  for (const target of targets) {
    if (observedTargets.has(target))
      continue
    observedTargets.add(target)
    observer.observe(target, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['src'],
    })
  }

  return foundVideo
}
