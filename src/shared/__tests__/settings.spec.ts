import { describe, expect, it } from 'vitest'
import {
  SETTINGS_SCHEMA_VERSION,
  createDefaultSettings,
  findMatchingSiteRule,
  isSiteDisabled,
  normalizeSettings,
  normalizeSitePattern,
  validateSettingsImport,
} from '../settings'

describe('settings normalization', () => {
  it('returns defaults for invalid input', () => {
    const settings = normalizeSettings(null)
    expect(settings.schemaVersion).toBe(SETTINGS_SCHEMA_VERSION)
    expect(settings.enabled).toBe(true)
    expect(settings.keymapPreset).toBe('standard')
    expect(settings.behavior.seekStep).toBe(3)
    expect(settings.feedback.toastPosition).toBe('top-center')
    expect(settings.onboarding.dismissed).toBe(false)
  })

  it('merges partial settings and clamps numeric fields', () => {
    const settings = normalizeSettings({
      enabled: false,
      keymapPreset: 'oneHand',
      behavior: {
        seekStep: 999,
        volumeStep: -1,
        speedStep: 0.25,
        rememberSitePreferences: true,
        prefixMode: true,
        prefixKey: 'g',
      },
      feedback: {
        toastEnabled: false,
        toastDuration: 50,
        toastPosition: 'bottom-right',
        outlineColor: 'not-a-color',
        subtitleFontSize: 200,
        subtitleBackgroundOpacity: 2,
        hudPosition: { right: 100.4, bottom: -5 },
      },
      shortcuts: {
        playPause: 'k',
        mute: 'ctrl+m',
      },
    })

    expect(settings.enabled).toBe(false)
    expect(settings.keymapPreset).toBe('oneHand')
    expect(settings.behavior.seekStep).toBe(120)
    expect(settings.behavior.volumeStep).toBe(0.01)
    expect(settings.behavior.speedStep).toBe(0.25)
    expect(settings.behavior.prefixMode).toBe(true)
    expect(settings.feedback.toastEnabled).toBe(false)
    expect(settings.feedback.toastDuration).toBe(300)
    expect(settings.feedback.toastPosition).toBe('bottom-right')
    expect(settings.feedback.outlineColor).toBe('#FF5A4E')
    expect(settings.feedback.subtitleFontSize).toBe(96)
    expect(settings.feedback.subtitleBackgroundOpacity).toBe(1)
    expect(settings.feedback.hudPosition).toEqual({ right: 100, bottom: 0 })
    expect(settings.shortcuts.playPause).toBe('k')
    expect(settings.shortcuts.mute).toBe('ctrl+m')
    expect(settings.shortcuts.help).toBe('shift+/')
  })

  it('drops duplicate shortcut tokens instead of keeping conflicts', () => {
    const settings = normalizeSettings({
      shortcuts: {
        playPause: 'x',
        speedDown: 'x',
      },
    })
    const values = Object.values(settings.shortcuts).filter(Boolean)
    expect(new Set(values).size).toBe(values.length)
    expect(settings.shortcuts.playPause).toBe('x')
    expect(settings.shortcuts.speedDown).toBe('')
    expect(settings.shortcuts.seekBack).toBe('h')
  })

  it('normalizes domains and supports exact/wildcard rules with exact priority', () => {
    expect(normalizeSitePattern('https://Example.com/watch?v=1')).toBe('example.com')
    expect(normalizeSitePattern('*.Example.com')).toBe('*.example.com')
    expect(normalizeSitePattern('bad domain')).toBeNull()
    expect(normalizeSitePattern('*')).toBeNull()
    expect(normalizeSitePattern('')).toBeNull()

    const settings = normalizeSettings({
      sites: {
        '*.example.com': { disabled: true },
        'video.example.com': { disabled: false },
        'localhost': { disabled: true },
      },
    })
    expect(isSiteDisabled(settings, 'www.example.com')).toBe(true)
    expect(isSiteDisabled(settings, 'video.example.com')).toBe(false)
    expect(isSiteDisabled(settings, 'example.com')).toBe(true)
    expect(isSiteDisabled(settings, 'localhost')).toBe(true)
    expect(isSiteDisabled(settings, 'other.com')).toBe(false)
    expect(findMatchingSiteRule(settings, 'a.example.com')?.pattern).toBe('*.example.com')
  })

  it('normalizes site preferences', () => {
    const settings = normalizeSettings({
      sitePreferences: {
        'example.com': {
          playbackRate: 100,
          volume: -1,
          muted: true,
          updatedAt: 123,
        },
        '*.example.com': {
          playbackRate: 2,
          volume: 0.5,
          muted: false,
          updatedAt: 1,
        },
      },
    })
    expect(Object.keys(settings.sitePreferences)).toEqual(['example.com'])
    expect(settings.sitePreferences['example.com']).toEqual({
      playbackRate: 16,
      volume: 0,
      muted: true,
      updatedAt: 123,
    })
  })
})

describe('settings import validation', () => {
  it('accepts a valid exported settings object', () => {
    const exported = createDefaultSettings()
    const result = validateSettingsImport(exported)
    expect(result.valid).toBe(true)
    if (result.valid) {
      expect(result.settings.shortcuts).toEqual(exported.shortcuts)
      expect(result.settings.behavior).toEqual(exported.behavior)
    }
  })

  it('rejects invalid shapes and field values with detail', () => {
    expect(validateSettingsImport([]).valid).toBe(false)
    expect(validateSettingsImport({ shortcuts: { playPause: '' } })).toMatchObject({ valid: false })
    expect(validateSettingsImport({ shortcuts: { playPause: 'ctrl+w' } })).toMatchObject({ valid: false })
    expect(validateSettingsImport({ shortcuts: { unknownAction: 'k' } })).toMatchObject({ valid: false })
    expect(validateSettingsImport({ shortcuts: { playPause: 'k', mute: 'k' } })).toMatchObject({ valid: false })
    expect(validateSettingsImport({ behavior: { seekStep: 0 } })).toMatchObject({ valid: false })
    expect(validateSettingsImport({ feedback: { outlineColor: 'red' } })).toMatchObject({ valid: false })
    expect(validateSettingsImport({ sites: { 'not a domain': { disabled: true } } })).toMatchObject({ valid: false })
    expect(validateSettingsImport({ behavior: { prefixMode: true, prefixKey: 'k' }, shortcuts: { playPause: 'k' } })).toMatchObject({ valid: false })
  })

  it('merges partial import with defaults', () => {
    const result = validateSettingsImport({ feedback: { theme: 'light' } })
    expect(result.valid).toBe(true)
    if (result.valid) {
      expect(result.settings.feedback.theme).toBe('light')
      expect(result.settings.feedback.toastEnabled).toBe(true)
      expect(result.settings.shortcuts.playPause).toBe('Space')
    }
    const custom = validateSettingsImport({ shortcuts: { playPause: 'q', volumeUp: 'e' } })
    expect(custom.valid).toBe(true)
    if (custom.valid) {
      expect(custom.settings.shortcuts.playPause).toBe('q')
      expect(custom.settings.shortcuts.volumeUp).toBe('e')
      expect(custom.settings.shortcuts.mute).toBe('m')
    }
    const partialConflict = validateSettingsImport({ shortcuts: { playPause: 'k' } })
    expect(partialConflict.valid).toBe(false)
  })
})
