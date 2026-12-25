import type { Locale } from './i18n'
import { locale as currentLocale, translate } from './i18n'

export type KeymapPreset = 'standard' | 'oneHand' | 'custom'

export const ACTION_IDS = [
  'playPause',
  'fullscreen',
  'seekBack',
  'seekForward',
  'seekBackLarge',
  'seekForwardLarge',
  'speedDown',
  'speedUp',
  'speedReset',
  'volumeDown',
  'volumeUp',
  'mute',
  'previousVideo',
  'nextVideo',
  'pictureInPicture',
  'toggleLoop',
  'markA',
  'markB',
  'clearAB',
  'frameBack',
  'frameForward',
  'screenshot',
  'copyTimestamp',
  'toggleSubtitles',
  'cycleAudioTrack',
  'toggleTempDisable',
  'help',
] as const

export type ActionId = typeof ACTION_IDS[number]

export type ActionGroup = 'playback' | 'progress' | 'speed' | 'volume' | 'video' | 'clip' | 'tools' | 'system'

export interface ActionDefinition {
  id: ActionId
  group: ActionGroup
  labelKey: string
  descKey?: string
}

export const ACTION_GROUPS: { id: ActionGroup; labelKey: string }[] = [
  { id: 'playback', labelKey: 'group.playback' },
  { id: 'progress', labelKey: 'group.progress' },
  { id: 'speed', labelKey: 'group.speed' },
  { id: 'volume', labelKey: 'group.volume' },
  { id: 'video', labelKey: 'group.video' },
  { id: 'clip', labelKey: 'group.clip' },
  { id: 'tools', labelKey: 'group.tools' },
  { id: 'system', labelKey: 'group.system' },
]

export const ACTION_DEFINITIONS: ActionDefinition[] = [
  { id: 'playPause', group: 'playback', labelKey: 'action.playPause' },
  { id: 'fullscreen', group: 'playback', labelKey: 'action.fullscreen' },
  { id: 'seekBack', group: 'progress', labelKey: 'action.seekBack' },
  { id: 'seekForward', group: 'progress', labelKey: 'action.seekForward' },
  { id: 'seekBackLarge', group: 'progress', labelKey: 'action.seekBackLarge' },
  { id: 'seekForwardLarge', group: 'progress', labelKey: 'action.seekForwardLarge' },
  { id: 'frameBack', group: 'progress', labelKey: 'action.frameBack', descKey: 'action.frameBack.desc' },
  { id: 'frameForward', group: 'progress', labelKey: 'action.frameForward', descKey: 'action.frameForward.desc' },
  { id: 'speedDown', group: 'speed', labelKey: 'action.speedDown' },
  { id: 'speedUp', group: 'speed', labelKey: 'action.speedUp' },
  { id: 'speedReset', group: 'speed', labelKey: 'action.speedReset' },
  { id: 'volumeDown', group: 'volume', labelKey: 'action.volumeDown' },
  { id: 'volumeUp', group: 'volume', labelKey: 'action.volumeUp' },
  { id: 'mute', group: 'volume', labelKey: 'action.mute' },
  { id: 'previousVideo', group: 'video', labelKey: 'action.previousVideo', descKey: 'action.previousVideo.desc' },
  { id: 'nextVideo', group: 'video', labelKey: 'action.nextVideo', descKey: 'action.nextVideo.desc' },
  { id: 'pictureInPicture', group: 'video', labelKey: 'action.pictureInPicture', descKey: 'action.pictureInPicture.desc' },
  { id: 'toggleLoop', group: 'video', labelKey: 'action.toggleLoop', descKey: 'action.toggleLoop.desc' },
  { id: 'markA', group: 'clip', labelKey: 'action.markA', descKey: 'action.markA.desc' },
  { id: 'markB', group: 'clip', labelKey: 'action.markB', descKey: 'action.markB.desc' },
  { id: 'clearAB', group: 'clip', labelKey: 'action.clearAB', descKey: 'action.clearAB.desc' },
  { id: 'screenshot', group: 'tools', labelKey: 'action.screenshot', descKey: 'action.screenshot.desc' },
  { id: 'copyTimestamp', group: 'tools', labelKey: 'action.copyTimestamp', descKey: 'action.copyTimestamp.desc' },
  { id: 'toggleSubtitles', group: 'tools', labelKey: 'action.toggleSubtitles', descKey: 'action.toggleSubtitles.desc' },
  { id: 'cycleAudioTrack', group: 'tools', labelKey: 'action.cycleAudioTrack', descKey: 'action.cycleAudioTrack.desc' },
  { id: 'toggleTempDisable', group: 'system', labelKey: 'action.toggleTempDisable', descKey: 'action.toggleTempDisable.desc' },
  { id: 'help', group: 'system', labelKey: 'action.help', descKey: 'action.help.desc' },
]

export type ShortcutMap = Record<ActionId, string>

export const DEFAULT_SHORTCUTS: ShortcutMap = {
  playPause: 'Space',
  fullscreen: 'f',
  seekBack: 'h',
  seekForward: 'l',
  seekBackLarge: 'shift+h',
  seekForwardLarge: 'shift+l',
  speedDown: 'x',
  speedUp: 'c',
  speedReset: 'z',
  volumeDown: 'j',
  volumeUp: 'k',
  mute: 'm',
  previousVideo: '[',
  nextVideo: ']',
  pictureInPicture: 'p',
  toggleLoop: 'r',
  markA: 'a',
  markB: 'b',
  clearAB: 'shift+a',
  frameBack: ',',
  frameForward: '.',
  screenshot: 's',
  copyTimestamp: 't',
  toggleSubtitles: 'u',
  cycleAudioTrack: 'o',
  toggleTempDisable: 'alt+shift+v',
  help: 'shift+/',
}

export const ONE_HAND_SHORTCUTS: ShortcutMap = {
  playPause: 'Space',
  fullscreen: 'f',
  seekBack: 'a',
  seekForward: 'd',
  seekBackLarge: 'q',
  seekForwardLarge: 'e',
  speedDown: 'z',
  speedUp: 'c',
  speedReset: 'x',
  volumeDown: 's',
  volumeUp: 'w',
  mute: 'm',
  previousVideo: '1',
  nextVideo: '2',
  pictureInPicture: 'p',
  toggleLoop: 'r',
  markA: 'n',
  markB: 'b',
  clearAB: 'shift+n',
  frameBack: ',',
  frameForward: '.',
  screenshot: 't',
  copyTimestamp: 'y',
  toggleSubtitles: 'u',
  cycleAudioTrack: 'o',
  toggleTempDisable: 'alt+shift+v',
  help: 'shift+/',
}

export function getPresetShortcuts(preset: KeymapPreset): ShortcutMap {
  if (preset === 'oneHand')
    return { ...ONE_HAND_SHORTCUTS }
  return { ...DEFAULT_SHORTCUTS }
}

/** KeyboardEvent.key -> US 键盘上对应的未按 Shift 的基础键 */
const SHIFT_SYMBOL_MAP: Record<string, string> = {
  '~': '`',
  '!': '1',
  '@': '2',
  '#': '3',
  '$': '4',
  '%': '5',
  '^': '6',
  '&': '7',
  '*': '8',
  '(': '9',
  ')': '0',
  '_': '-',
  '+': '=',
  '{': '[',
  '}': ']',
  '|': '\\',
  ':': ';',
  '"': '\'',
  '<': ',',
  '>': '.',
  '?': '/',
}

const MODIFIER_KEYS = new Set(['Shift', 'Control', 'Alt', 'Meta', 'AltGraph', 'CapsLock', 'Fn', 'FnLock', 'OS', 'Super', 'Symbol', 'Hyper'])

/** 把 Shift 后的符号映射回基础键，便于展示（如 shift+/ -> ?） */
const SHIFTED_KEY_DISPLAY: Record<string, string> = Object.fromEntries(
  Object.entries(SHIFT_SYMBOL_MAP).map(([shifted, base]) => [base, shifted]),
)

const NAMED_KEY_DISPLAY: Record<string, string> = {
  Space: 'Space',
  Escape: 'Esc',
  Enter: 'Enter',
  Backspace: 'Backspace',
  Tab: 'Tab',
  Delete: 'Delete',
  ArrowLeft: '←',
  ArrowRight: '→',
  ArrowUp: '↑',
  ArrowDown: '↓',
  Home: 'Home',
  End: 'End',
  PageUp: 'PageUp',
  PageDown: 'PageDown',
}

function normalizeKeyName(key: string): { base: string; implicitShift: boolean } | null {
  if (!key || MODIFIER_KEYS.has(key))
    return null

  if (key === ' ' || key === 'Spacebar')
    return { base: 'Space', implicitShift: false }

  if (key.length === 1) {
    if (SHIFT_SYMBOL_MAP[key])
      return { base: SHIFT_SYMBOL_MAP[key], implicitShift: true }
    if (key >= 'A' && key <= 'Z')
      return { base: key.toLowerCase(), implicitShift: true }
    return { base: key.toLowerCase(), implicitShift: false }
  }

  return { base: key, implicitShift: false }
}

/**
 * 将键盘事件转换成规范化的快捷键 token。
 * 例：h -> "h"，Shift+H -> "shift+h"，? -> "shift+/"，Ctrl+Shift+K -> "ctrl+shift+k"。
 */
export function getKeyToken(event: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'altKey' | 'shiftKey' | 'metaKey'>): string | null {
  const normalized = normalizeKeyName(event.key)
  if (!normalized)
    return null

  const modifiers: string[] = []
  if (event.ctrlKey)
    modifiers.push('ctrl')
  if (event.altKey)
    modifiers.push('alt')
  if (event.shiftKey || normalized.implicitShift)
    modifiers.push('shift')
  if (event.metaKey)
    modifiers.push('meta')

  return [...modifiers, normalized.base].join('+')
}

const MODIFIER_SET = new Set(['ctrl', 'alt', 'shift', 'meta'])

export function isValidShortcutToken(token: unknown): token is string {
  if (typeof token !== 'string' || !token || /\s/.test(token))
    return false
  const parts = token.split('+')
  if (parts.some(part => !part))
    return false
  const base = parts[parts.length - 1]
  if (MODIFIER_SET.has(base.toLowerCase()))
    return false
  const modifiers = parts.slice(0, -1)
  const seen = new Set<string>()
  for (const modifier of modifiers) {
    const lower = modifier.toLowerCase()
    if (!MODIFIER_SET.has(lower) || modifier !== lower || seen.has(lower))
      return false
    seen.add(lower)
  }
  return true
}

export function formatKeyToken(token: string, locale: Locale = currentLocale.value): string {
  if (!token)
    return '—'

  const parts = token.split('+')
  const base = parts[parts.length - 1]
  const modifiers = parts.slice(0, -1)
  const hasShift = modifiers.includes('shift')

  let displayKey: string
  let resolvedModifiers = modifiers
  if (base.length === 1) {
    if (/[a-z]/.test(base)) {
      displayKey = hasShift ? base.toUpperCase() : base
    }
    else if (hasShift && SHIFTED_KEY_DISPLAY[base]) {
      displayKey = SHIFTED_KEY_DISPLAY[base]
      resolvedModifiers = modifiers.filter(mod => mod !== 'shift')
    }
    else {
      displayKey = base
    }
  }
  else if (base === 'Space') {
    displayKey = translate('key.space', locale)
  }
  else {
    displayKey = NAMED_KEY_DISPLAY[base] ?? base
  }

  const modifierLabels: Record<string, string> = {
    ctrl: 'Ctrl',
    alt: 'Alt',
    shift: 'Shift',
    meta: 'Cmd',
  }

  return [...resolvedModifiers.map(mod => modifierLabels[mod] ?? mod), displayKey].join(' + ')
}

export const RESERVED_SHORTCUTS = new Set([
  'ctrl+w',
  'ctrl+t',
  'ctrl+n',
  'ctrl+r',
  'ctrl+l',
  'ctrl+q',
  'ctrl+shift+t',
  'ctrl+shift+n',
  'ctrl+shift+w',
  'ctrl+tab',
  'ctrl+shift+tab',
  'ctrl+pageup',
  'ctrl+pagedown',
  'alt+f4',
  'alt+arrowleft',
  'alt+arrowright',
  'f5',
  'f11',
  'f12',
  'meta+w',
  'meta+t',
  'meta+n',
  'meta+r',
  'meta+l',
  'meta+q',
  'meta+shift+t',
  'meta+shift+n',
  'meta+shift+w',
])

export function isReservedShortcut(token: string): boolean {
  return RESERVED_SHORTCUTS.has(token.toLowerCase())
}

export function findShortcutConflict(shortcuts: ShortcutMap, action: ActionId, token: string): ActionId | null {
  for (const id of ACTION_IDS) {
    if (id !== action && shortcuts[id] === token)
      return id
  }
  return null
}
