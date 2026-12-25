import { describe, expect, it } from 'vitest'
import {
  collectOpenShadowRoots,
  containsVideoDeep,
  getAllValidVideoElements,
  isValidVideo,
  nodeMayContainVideo,
} from '../discovery'

function appendVideo(parent: Node, withSource = false) {
  const video = document.createElement('video')
  if (withSource) {
    video.removeAttribute('src')
    const source = document.createElement('source')
    source.setAttribute('src', 'https://example.com/video.mp4')
    video.appendChild(source)
  }
  else {
    video.setAttribute('src', 'https://example.com/video.mp4')
  }
  parent.appendChild(video)
  return video
}

describe('video discovery', () => {
  it('validates videos with src or nested source elements', () => {
    const direct = appendVideo(document.body)
    const sourced = appendVideo(document.body, true)
    const empty = document.createElement('video')
    document.body.appendChild(empty)

    expect(isValidVideo(direct)).toBe(true)
    expect(isValidVideo(sourced)).toBe(true)
    expect(isValidVideo(empty)).toBe(false)
    expect(getAllValidVideoElements(document)).toEqual([direct, sourced])

    direct.remove()
    sourced.remove()
    empty.remove()
  })

  it('discovers videos inside nested open shadow roots', () => {
    const host = document.createElement('div')
    document.body.appendChild(host)
    const shadow = host.attachShadow({ mode: 'open' })
    const innerHost = document.createElement('div')
    shadow.appendChild(innerHost)
    const innerShadow = innerHost.attachShadow({ mode: 'open' })
    const video = appendVideo(innerShadow)

    expect(collectOpenShadowRoots(document)).toContain(shadow)
    expect(collectOpenShadowRoots(document)).toContain(innerShadow)
    expect(getAllValidVideoElements(document)).toContain(video)
    expect(containsVideoDeep(host)).toBe(true)
    expect(nodeMayContainVideo(host)).toBe(true)

    host.remove()
  })

  it('detects added nodes that contain a video or shadow host', () => {
    const wrapper = document.createElement('section')
    const nested = document.createElement('div')
    appendVideo(nested)
    wrapper.appendChild(nested)
    expect(nodeMayContainVideo(wrapper)).toBe(true)

    const text = document.createTextNode('hello')
    expect(nodeMayContainVideo(text)).toBe(false)

    const shadowHost = document.createElement('div')
    const shadow = shadowHost.attachShadow({ mode: 'open' })
    appendVideo(shadow)
    expect(nodeMayContainVideo(shadowHost)).toBe(true)
  })
})
