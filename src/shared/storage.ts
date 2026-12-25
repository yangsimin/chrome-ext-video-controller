import { storage } from 'webextension-polyfill'
import type { Settings } from './settings'
import {
  SETTINGS_STORAGE_KEY,
  createDefaultSettings,
  normalizeSettings,
} from './settings'

export async function loadSettings(): Promise<Settings> {
  try {
    const result = await storage.local.get(SETTINGS_STORAGE_KEY)
    return normalizeSettings(result[SETTINGS_STORAGE_KEY])
  }
  catch {
    return createDefaultSettings()
  }
}

export async function saveSettings(settings: Settings): Promise<Settings> {
  const normalized = normalizeSettings(settings)
  await storage.local.set({ [SETTINGS_STORAGE_KEY]: normalized })
  return normalized
}

let writeQueue: Promise<Settings> = Promise.resolve(createDefaultSettings())

/**
 * 基于最新持久化配置做局部更新，避免多个页面同时写入时互相覆盖。
 */
export function mutateSettings(mutator: (draft: Settings) => void | Settings): Promise<Settings> {
  const run = async (): Promise<Settings> => {
    const current = await loadSettings()
    const draft = normalizeSettings(current)
    const result = mutator(draft)
    const next = normalizeSettings(result ?? draft)
    await storage.local.set({ [SETTINGS_STORAGE_KEY]: next })
    return next
  }
  writeQueue = writeQueue.then(run, run)
  return writeQueue
}

export function subscribeSettings(listener: (settings: Settings) => void): () => void {
  const handler = (changes: Record<string, { newValue?: unknown; oldValue?: unknown }>, areaName: string) => {
    if (areaName !== 'local' || !(SETTINGS_STORAGE_KEY in changes))
      return
    listener(normalizeSettings(changes[SETTINGS_STORAGE_KEY].newValue))
  }
  storage.onChanged.addListener(handler)
  return () => storage.onChanged.removeListener(handler)
}

export function serializeSettings(settings: Settings): string {
  return JSON.stringify(normalizeSettings(settings), null, 2)
}
