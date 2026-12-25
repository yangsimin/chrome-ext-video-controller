import { describe, expect, it } from 'vitest'
import {
  ACTION_DEFINITIONS,
  ACTION_GROUPS,
  ACTION_IDS,
  DEFAULT_SHORTCUTS,
  ONE_HAND_SHORTCUTS,
  findShortcutConflict,
  formatKeyToken,
  getKeyToken,
  isReservedShortcut,
  isValidShortcutToken,
} from '../shortcuts'

function keyEvent(key: string, mods: Partial<Pick<KeyboardEvent, 'ctrlKey' | 'altKey' | 'shiftKey' | 'metaKey'>> = {}) {
  return {
    key,
    ctrlKey: false,
    altKey: false,
    shiftKey: false,
    metaKey: false,
    ...mods,
  }
}

describe('shortcut token parsing', () => {
  it('normalizes printable keys, modifiers and shifted symbols', () => {
    expect(getKeyToken(keyEvent(' '))).toBe('Space')
    expect(getKeyToken(keyEvent('h'))).toBe('h')
    expect(getKeyToken(keyEvent('H', { shiftKey: true }))).toBe('shift+h')
    expect(getKeyToken(keyEvent('?', { shiftKey: true }))).toBe('shift+/')
    expect(getKeyToken(keyEvent('K', { ctrlKey: true, shiftKey: true }))).toBe('ctrl+shift+k')
    expect(getKeyToken(keyEvent('ArrowLeft'))).toBe('ArrowLeft')
    expect(getKeyToken(keyEvent('Shift', { shiftKey: true }))).toBeNull()
    expect(getKeyToken(keyEvent('Control', { ctrlKey: true }))).toBeNull()
  })

  it('formats key tokens for display', () => {
    expect(formatKeyToken('h', 'zh-CN')).toBe('h')
    expect(formatKeyToken('shift+h', 'zh-CN')).toBe('Shift + H')
    expect(formatKeyToken('shift+/', 'zh-CN')).toBe('?')
    expect(formatKeyToken('alt+shift+v', 'en')).toBe('Alt + Shift + V')
    expect(formatKeyToken('Space', 'zh-CN')).toBe('空格')
    expect(formatKeyToken('Space', 'en')).toBe('Space')
    expect(formatKeyToken('', 'en')).toBe('—')
  })

  it('validates tokens and detects reserved/duplicate shortcuts', () => {
    expect(isValidShortcutToken('h')).toBe(true)
    expect(isValidShortcutToken('ctrl+shift+k')).toBe(true)
    expect(isValidShortcutToken('')).toBe(false)
    expect(isValidShortcutToken('shift+')).toBe(false)
    expect(isValidShortcutToken('Ctrl+K')).toBe(false)
    expect(isValidShortcutToken('ctrl+ctrl+k')).toBe(false)
    expect(isValidShortcutToken('shift')).toBe(false)

    expect(isReservedShortcut('ctrl+w')).toBe(true)
    expect(isReservedShortcut('f5')).toBe(true)
    expect(isReservedShortcut('h')).toBe(false)

    expect(findShortcutConflict(DEFAULT_SHORTCUTS, 'seekForward', 'h')).toBe('seekBack')
    expect(findShortcutConflict(DEFAULT_SHORTCUTS, 'seekForward', 'l')).toBeNull()
  })

  it('keeps every preset unique and free of reserved keys', () => {
    for (const preset of [DEFAULT_SHORTCUTS, ONE_HAND_SHORTCUTS]) {
      const used = new Set<string>()
      for (const id of ACTION_IDS) {
        const token = preset[id]
        expect(isValidShortcutToken(token)).toBe(true)
        expect(isReservedShortcut(token)).toBe(false)
        expect(used.has(token)).toBe(false)
        used.add(token)
      }
    }
  })

  it('defines metadata for every action and group', () => {
    expect(ACTION_DEFINITIONS.map(item => item.id).sort()).toEqual([...ACTION_IDS].sort())
    const groupIds = new Set(ACTION_GROUPS.map(group => group.id))
    for (const definition of ACTION_DEFINITIONS)
      expect(groupIds.has(definition.group)).toBe(true)
  })
})
