import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { MESSAGE_KEYS, messageText, setLanguage, t, translate } from '../i18n'
import { validateSettingsImport } from '../settings'

function placeholders(text: string): string[] {
  return [...text.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort()
}

describe('bilingual messages', () => {
  beforeEach(() => setLanguage('zh-CN'))
  afterEach(() => setLanguage('zh-CN'))

  it('defines every key in both locales with identical placeholders', () => {
    expect(MESSAGE_KEYS.length).toBeGreaterThan(200)
    for (const key of MESSAGE_KEYS) {
      const zhText = translate(key, 'zh-CN')
      const enText = translate(key, 'en')
      expect(zhText, `zh-CN ${key}`).not.toBe('')
      expect(enText, `en ${key}`).not.toBe('')
      expect(zhText, `zh-CN ${key}`).not.toBe(key)
      expect(enText, `en ${key}`).not.toBe(key)
      expect(placeholders(zhText), `placeholders ${key}`).toEqual(placeholders(enText))
    }
  })

  it('resolves nested localized message params when locale changes', () => {
    const message = { key: 'shortcuts.conflict', params: { action: { key: 'action.playPause' } } } as const
    expect(messageText(message)).toContain('播放 / 暂停')
    setLanguage('en')
    expect(messageText(message)).toContain('Play / Pause')
  })

  it('localizes config import validation errors in both languages', () => {
    const cases = [
      { raw: [], zh: '配置文件顶层必须是对象', en: 'Root must be an object' },
      { raw: { behavior: { seekStep: 0 } }, zh: '必须在 1 到 120 之间', en: 'must be between 1 and 120' },
      { raw: { shortcuts: { playPause: 'k', mute: 'k' } }, zh: '使用了相同按键', en: 'duplicates' },
      { raw: { sites: { 'not a domain': { disabled: true } } }, zh: '不是有效的域名', en: 'is not a valid domain' },
      { raw: { behavior: { prefixMode: true, prefixKey: 'q' }, shortcuts: { playPause: 'q' } }, zh: '前缀键', en: 'Prefix key' },
    ]
    for (const { raw, zh, en } of cases) {
      setLanguage('zh-CN')
      const zhResult = validateSettingsImport(raw)
      expect(zhResult.valid).toBe(false)
      if (!zhResult.valid)
        expect(zhResult.detail).toContain(zh)

      setLanguage('en')
      const enResult = validateSettingsImport(raw)
      expect(enResult.valid).toBe(false)
      if (!enResult.valid)
        expect(enResult.detail).toContain(en)
    }
  })

  it('localizes the Space keycap', () => {
    expect(t('key.space')).toBe('空格')
    setLanguage('en')
    expect(t('key.space')).toBe('Space')
  })
})
