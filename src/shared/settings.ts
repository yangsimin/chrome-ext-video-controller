import type { ActionId, KeymapPreset, ShortcutMap } from './shortcuts'
import {
  ACTION_IDS,
  DEFAULT_SHORTCUTS,
  ONE_HAND_SHORTCUTS,
  findShortcutConflict,
  getPresetShortcuts,
  isReservedShortcut,
  isValidShortcutToken,
} from './shortcuts'
import type { LanguageSetting } from './i18n'

export const SETTINGS_SCHEMA_VERSION = 1
export const SETTINGS_STORAGE_KEY = 'video-controller:settings'

export type ThemeMode = 'dark' | 'light'
export type ToastPosition = 'top-center' | 'bottom-right'

export interface BehaviorSettings {
  seekStep: number
  volumeStep: number
  speedStep: number
  rememberSitePreferences: boolean
  prefixMode: boolean
  prefixKey: string
}

export interface HudPosition {
  right: number
  bottom: number
}

export interface FeedbackSettings {
  toastEnabled: boolean
  toastDuration: number
  toastPosition: ToastPosition
  outlineEnabled: boolean
  outlineColor: string
  theme: ThemeMode
  language: LanguageSetting
  hudPosition: HudPosition | null
  subtitleFontSize: number
  subtitleColor: string
  subtitleBackground: string
  subtitleBackgroundOpacity: number
}

export interface SiteRule {
  disabled: boolean
}

export interface SitePreference {
  playbackRate: number
  volume: number
  muted: boolean
  updatedAt: number
}

export interface OnboardingState {
  dismissed: boolean
  lastSeenVersion: string
}

export interface Settings {
  schemaVersion: number
  enabled: boolean
  keymapPreset: KeymapPreset
  shortcuts: ShortcutMap
  behavior: BehaviorSettings
  feedback: FeedbackSettings
  sites: Record<string, SiteRule>
  sitePreferences: Record<string, SitePreference>
  onboarding: OnboardingState
}

export function createDefaultSettings(): Settings {
  return {
    schemaVersion: SETTINGS_SCHEMA_VERSION,
    enabled: true,
    keymapPreset: 'standard',
    shortcuts: { ...DEFAULT_SHORTCUTS },
    behavior: {
      seekStep: 3,
      volumeStep: 0.1,
      speedStep: 0.2,
      rememberSitePreferences: false,
      prefixMode: false,
      prefixKey: 'g',
    },
    feedback: {
      toastEnabled: true,
      toastDuration: 1000,
      toastPosition: 'top-center',
      outlineEnabled: true,
      outlineColor: '#FF5A4E',
      theme: 'light',
      language: 'auto',
      hudPosition: null,
      subtitleFontSize: 28,
      subtitleColor: '#FFFFFF',
      subtitleBackground: '#000000',
      subtitleBackgroundOpacity: 0.65,
    },
    sites: {},
    sitePreferences: {},
    onboarding: {
      dismissed: false,
      lastSeenVersion: '',
    },
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function clampNumber(value: unknown, fallback: number, min: number, max: number, decimals = 0): number {
  if (typeof value !== 'number' || !Number.isFinite(value))
    return fallback
  const clamped = Math.min(Math.max(value, min), max)
  if (decimals <= 0)
    return Math.round(clamped)
  const factor = 10 ** decimals
  return Math.round(clamped * factor) / factor
}

function normalizeHexColor(value: unknown, fallback: string): string {
  if (typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value))
    return value.toUpperCase()
  return fallback
}

export function normalizeSitePattern(input: string): string | null {
  if (typeof input !== 'string')
    return null
  let raw = input.trim().toLowerCase()
  if (!raw)
    return null
  if (raw.includes('://')) {
    try {
      raw = new URL(raw).hostname.toLowerCase()
    }
    catch {
      return null
    }
  }
  raw = raw.replace(/\/.*$/, '').replace(/:\d+$/, '').replace(/^\*\./, '*.').replace(/^\.+/, '')
  if (!raw || raw.includes('..') || raw.includes(' ') || (raw.includes('*') && !raw.startsWith('*.')))
    return null
  if (raw === '*')
    return null
  const host = raw.startsWith('*.') ? raw.slice(2) : raw
  if (!host || host.length > 253)
    return null
  if (!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*$/.test(host))
    return null
  return raw
}

export function normalizeSettings(raw: unknown): Settings {
  const defaults = createDefaultSettings()
  if (!isRecord(raw))
    return defaults

  const rawShortcuts = isRecord(raw.shortcuts) ? raw.shortcuts : {}
  const shortcuts = { ...DEFAULT_SHORTCUTS }
  const usedTokens = new Set<string>()
  for (const id of ACTION_IDS) {
    const candidate = rawShortcuts[id]
    if (isValidShortcutToken(candidate) && !usedTokens.has(candidate)) {
      shortcuts[id] = candidate
      usedTokens.add(candidate)
    }
    else {
      const fallback = DEFAULT_SHORTCUTS[id]
      shortcuts[id] = usedTokens.has(fallback) ? '' : fallback
      if (shortcuts[id])
        usedTokens.add(fallback)
    }
  }

  const presetRaw = raw.keymapPreset
  const keymapPreset: KeymapPreset = (presetRaw === 'standard' || presetRaw === 'oneHand' || presetRaw === 'custom')
    ? presetRaw
    : 'standard'

  const rawBehavior = isRecord(raw.behavior) ? raw.behavior : {}
  const behavior: BehaviorSettings = {
    seekStep: clampNumber(rawBehavior.seekStep, defaults.behavior.seekStep, 1, 120, 1),
    volumeStep: clampNumber(rawBehavior.volumeStep, defaults.behavior.volumeStep, 0.01, 1, 2),
    speedStep: clampNumber(rawBehavior.speedStep, defaults.behavior.speedStep, 0.05, 2, 2),
    rememberSitePreferences: typeof rawBehavior.rememberSitePreferences === 'boolean'
      ? rawBehavior.rememberSitePreferences
      : defaults.behavior.rememberSitePreferences,
    prefixMode: typeof rawBehavior.prefixMode === 'boolean'
      ? rawBehavior.prefixMode
      : defaults.behavior.prefixMode,
    prefixKey: isValidShortcutToken(rawBehavior.prefixKey)
      ? rawBehavior.prefixKey
      : defaults.behavior.prefixKey,
  }

  const rawFeedback = isRecord(raw.feedback) ? raw.feedback : {}
  const hudPositionRaw = isRecord(rawFeedback.hudPosition) ? rawFeedback.hudPosition : null
  const feedback: FeedbackSettings = {
    toastEnabled: typeof rawFeedback.toastEnabled === 'boolean'
      ? rawFeedback.toastEnabled
      : defaults.feedback.toastEnabled,
    toastDuration: clampNumber(rawFeedback.toastDuration, defaults.feedback.toastDuration, 300, 10000, 0),
    toastPosition: rawFeedback.toastPosition === 'bottom-right' ? 'bottom-right' : 'top-center',
    outlineEnabled: typeof rawFeedback.outlineEnabled === 'boolean'
      ? rawFeedback.outlineEnabled
      : defaults.feedback.outlineEnabled,
    outlineColor: normalizeHexColor(rawFeedback.outlineColor, defaults.feedback.outlineColor),
    theme: (rawFeedback.theme === 'light' || rawFeedback.theme === 'dark')
      ? rawFeedback.theme
      : defaults.feedback.theme,
    language: (rawFeedback.language === 'zh-CN' || rawFeedback.language === 'en')
      ? rawFeedback.language
      : 'auto',
    hudPosition: hudPositionRaw
      ? {
          right: clampNumber(hudPositionRaw.right, 20, 0, 10000, 0),
          bottom: clampNumber(hudPositionRaw.bottom, 20, 0, 10000, 0),
        }
      : null,
    subtitleFontSize: clampNumber(rawFeedback.subtitleFontSize, defaults.feedback.subtitleFontSize, 12, 96, 0),
    subtitleColor: normalizeHexColor(rawFeedback.subtitleColor, defaults.feedback.subtitleColor),
    subtitleBackground: normalizeHexColor(rawFeedback.subtitleBackground, defaults.feedback.subtitleBackground),
    subtitleBackgroundOpacity: clampNumber(
      rawFeedback.subtitleBackgroundOpacity,
      defaults.feedback.subtitleBackgroundOpacity,
      0,
      1,
      2,
    ),
  }

  const sites: Record<string, SiteRule> = {}
  if (isRecord(raw.sites)) {
    for (const [key, value] of Object.entries(raw.sites)) {
      const pattern = normalizeSitePattern(key)
      if (!pattern || !isRecord(value))
        continue
      sites[pattern] = {
        disabled: typeof value.disabled === 'boolean' ? value.disabled : true,
      }
    }
  }

  const sitePreferences: Record<string, SitePreference> = {}
  if (isRecord(raw.sitePreferences)) {
    for (const [key, value] of Object.entries(raw.sitePreferences)) {
      const host = normalizeSitePattern(key)
      if (!host || host.startsWith('*.') || !isRecord(value))
        continue
      sitePreferences[host] = {
        playbackRate: clampNumber(value.playbackRate, 1, 0.1, 16, 2),
        volume: clampNumber(value.volume, 1, 0, 1, 2),
        muted: typeof value.muted === 'boolean' ? value.muted : false,
        updatedAt: clampNumber(value.updatedAt, 0, 0, Number.MAX_SAFE_INTEGER, 0),
      }
    }
  }

  const rawOnboarding = isRecord(raw.onboarding) ? raw.onboarding : {}
  const onboarding: OnboardingState = {
    dismissed: typeof rawOnboarding.dismissed === 'boolean'
      ? rawOnboarding.dismissed
      : defaults.onboarding.dismissed,
    lastSeenVersion: typeof rawOnboarding.lastSeenVersion === 'string'
      ? rawOnboarding.lastSeenVersion
      : defaults.onboarding.lastSeenVersion,
  }

  return {
    schemaVersion: SETTINGS_SCHEMA_VERSION,
    enabled: typeof raw.enabled === 'boolean' ? raw.enabled : defaults.enabled,
    keymapPreset,
    shortcuts,
    behavior,
    feedback,
    sites,
    sitePreferences,
    onboarding,
  }
}

/** 精确规则优先于通配规则；通配规则按最长后缀匹配 */
export function findMatchingSiteRule(settings: Settings, hostname: string): { pattern: string; rule: SiteRule } | null {
  const host = hostname.toLowerCase()
  const exact = settings.sites[host]
  if (exact)
    return { pattern: host, rule: exact }

  const wildcardEntries = Object.entries(settings.sites)
    .filter(([pattern]) => pattern.startsWith('*.'))
    .sort(([a], [b]) => b.length - a.length)

  for (const [pattern, rule] of wildcardEntries) {
    const suffix = pattern.slice(2)
    if (host === suffix || host.endsWith(`.${suffix}`))
      return { pattern, rule }
  }
  return null
}

export function isSiteDisabled(settings: Settings, hostname: string): boolean {
  return findMatchingSiteRule(settings, hostname)?.rule.disabled === true
}

export function createDefaultPresetShortcuts(preset: KeymapPreset): ShortcutMap {
  if (preset === 'oneHand')
    return { ...ONE_HAND_SHORTCUTS }
  return getPresetShortcuts(preset)
}

export interface SettingsExportValidationSuccess {
  valid: true
  settings: Settings
}

export interface SettingsExportValidationFailure {
  valid: false
  detail: string
}

export function validateSettingsImport(raw: unknown): SettingsExportValidationSuccess | SettingsExportValidationFailure {
  if (!isRecord(raw))
    return { valid: false, detail: 'root must be an object' }

  const fail = (detail: string): SettingsExportValidationFailure => ({ valid: false, detail })

  if (raw.schemaVersion !== undefined && (typeof raw.schemaVersion !== 'number' || !Number.isFinite(raw.schemaVersion)))
    return fail('schemaVersion must be a number')
  if (raw.enabled !== undefined && typeof raw.enabled !== 'boolean')
    return fail('enabled must be boolean')
  if (raw.keymapPreset !== undefined && !['standard', 'oneHand', 'custom'].includes(raw.keymapPreset as string))
    return fail('keymapPreset is invalid')

  let mergedShortcuts: ShortcutMap | null = null
  if (raw.shortcuts !== undefined) {
    if (!isRecord(raw.shortcuts))
      return fail('shortcuts must be an object')
    for (const key of Object.keys(raw.shortcuts)) {
      if (!ACTION_IDS.includes(key as ActionId))
        return fail(`shortcuts.${key} is unknown`)
    }
    mergedShortcuts = { ...DEFAULT_SHORTCUTS }
    for (const id of ACTION_IDS) {
      const value = raw.shortcuts[id]
      if (value === undefined)
        continue
      if (!isValidShortcutToken(value))
        return fail(`shortcuts.${id} is not a valid key`)
      if (isReservedShortcut(value))
        return fail(`shortcuts.${id} uses a browser-reserved key`)
      mergedShortcuts[id] = value
    }
    const seenTokens = new Map<string, ActionId>()
    for (const id of ACTION_IDS) {
      const token = mergedShortcuts[id]
      const conflict = seenTokens.get(token)
      if (conflict)
        return fail(`shortcuts.${id} duplicates shortcuts.${conflict}`)
      seenTokens.set(token, id)
    }
  }

  if (raw.behavior !== undefined) {
    if (!isRecord(raw.behavior))
      return fail('behavior must be an object')
    const b = raw.behavior
    const numericFields: Array<[string, number, number]> = [
      ['seekStep', 1, 120],
      ['volumeStep', 0.01, 1],
      ['speedStep', 0.05, 2],
    ]
    for (const [field, min, max] of numericFields) {
      const value = b[field]
      if (value !== undefined && (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max))
        return fail(`behavior.${field} must be between ${min} and ${max}`)
    }
    if (b.rememberSitePreferences !== undefined && typeof b.rememberSitePreferences !== 'boolean')
      return fail('behavior.rememberSitePreferences must be boolean')
    if (b.prefixMode !== undefined && typeof b.prefixMode !== 'boolean')
      return fail('behavior.prefixMode must be boolean')
    if (b.prefixKey !== undefined) {
      if (!isValidShortcutToken(b.prefixKey))
        return fail('behavior.prefixKey is not a valid key')
      if (isReservedShortcut(b.prefixKey))
        return fail('behavior.prefixKey uses a browser-reserved key')
    }
  }

  if (raw.feedback !== undefined) {
    if (!isRecord(raw.feedback))
      return fail('feedback must be an object')
    const f = raw.feedback
    if (f.toastEnabled !== undefined && typeof f.toastEnabled !== 'boolean')
      return fail('feedback.toastEnabled must be boolean')
    if (f.toastDuration !== undefined && (typeof f.toastDuration !== 'number' || !Number.isFinite(f.toastDuration) || f.toastDuration < 300 || f.toastDuration > 10000))
      return fail('feedback.toastDuration must be between 300 and 10000')
    if (f.toastPosition !== undefined && f.toastPosition !== 'top-center' && f.toastPosition !== 'bottom-right')
      return fail('feedback.toastPosition is invalid')
    if (f.outlineEnabled !== undefined && typeof f.outlineEnabled !== 'boolean')
      return fail('feedback.outlineEnabled must be boolean')
    for (const colorField of ['outlineColor', 'subtitleColor', 'subtitleBackground']) {
      if (f[colorField] !== undefined && !(typeof f[colorField] === 'string' && /^#[0-9a-fA-F]{6}$/.test(f[colorField] as string)))
        return fail(`feedback.${colorField} must be a hex color`)
    }
    if (f.theme !== undefined && f.theme !== 'dark' && f.theme !== 'light')
      return fail('feedback.theme is invalid')
    if (f.language !== undefined && !['auto', 'zh-CN', 'en'].includes(f.language as string))
      return fail('feedback.language is invalid')
    const hudPositionValue = f.hudPosition
    if (hudPositionValue !== undefined && hudPositionValue !== null) {
      if (!isRecord(hudPositionValue) || typeof hudPositionValue.right !== 'number' || typeof hudPositionValue.bottom !== 'number')
        return fail('feedback.hudPosition is invalid')
    }
    if (f.subtitleFontSize !== undefined && (typeof f.subtitleFontSize !== 'number' || f.subtitleFontSize < 12 || f.subtitleFontSize > 96))
      return fail('feedback.subtitleFontSize must be between 12 and 96')
    if (f.subtitleBackgroundOpacity !== undefined && (typeof f.subtitleBackgroundOpacity !== 'number' || f.subtitleBackgroundOpacity < 0 || f.subtitleBackgroundOpacity > 1))
      return fail('feedback.subtitleBackgroundOpacity must be between 0 and 1')
  }

  if (raw.sites !== undefined) {
    if (!isRecord(raw.sites))
      return fail('sites must be an object')
    for (const [pattern, value] of Object.entries(raw.sites)) {
      if (!normalizeSitePattern(pattern))
        return fail(`sites.${pattern} is not a valid domain`)
      if (!isRecord(value) || typeof value.disabled !== 'boolean')
        return fail(`sites.${pattern}.disabled must be boolean`)
    }
  }

  if (raw.sitePreferences !== undefined) {
    if (!isRecord(raw.sitePreferences))
      return fail('sitePreferences must be an object')
    for (const [host, value] of Object.entries(raw.sitePreferences)) {
      if (!normalizeSitePattern(host) || host.startsWith('*.'))
        return fail(`sitePreferences.${host} is not a valid hostname`)
      if (!isRecord(value))
        return fail(`sitePreferences.${host} must be an object`)
    }
  }

  if (raw.onboarding !== undefined) {
    if (!isRecord(raw.onboarding))
      return fail('onboarding must be an object')
    if (raw.onboarding.dismissed !== undefined && typeof raw.onboarding.dismissed !== 'boolean')
      return fail('onboarding.dismissed must be boolean')
    if (raw.onboarding.lastSeenVersion !== undefined && typeof raw.onboarding.lastSeenVersion !== 'string')
      return fail('onboarding.lastSeenVersion must be string')
  }

  const candidate = normalizeSettings({
    ...createDefaultSettings(),
    ...raw,
    shortcuts: mergedShortcuts ?? { ...DEFAULT_SHORTCUTS },
    behavior: { ...createDefaultSettings().behavior, ...(isRecord(raw.behavior) ? raw.behavior : {}) },
    feedback: { ...createDefaultSettings().feedback, ...(isRecord(raw.feedback) ? raw.feedback : {}) },
    onboarding: { ...createDefaultSettings().onboarding, ...(isRecord(raw.onboarding) ? raw.onboarding : {}) },
  })

  if (candidate.behavior.prefixMode) {
    const conflicting = ACTION_IDS.find(id => candidate.shortcuts[id] === candidate.behavior.prefixKey)
    if (conflicting)
      return fail(`behavior.prefixKey conflicts with shortcuts.${conflicting}`)
  }

  return { valid: true, settings: candidate }
}

export function validateShortcutChange(
  shortcuts: ShortcutMap,
  action: ActionId,
  token: string,
  prefixMode: boolean,
  prefixKey: string,
): { ok: true } | { ok: false; reason: 'reserved' | 'conflict'; conflictAction?: ActionId } {
  if (!isValidShortcutToken(token))
    return { ok: false, reason: 'reserved' }
  if (isReservedShortcut(token))
    return { ok: false, reason: 'reserved' }
  const conflictAction = findShortcutConflict(shortcuts, action, token)
  if (conflictAction)
    return { ok: false, reason: 'conflict', conflictAction }
  if (prefixMode && token === prefixKey)
    return { ok: false, reason: 'conflict' }
  return { ok: true }
}
