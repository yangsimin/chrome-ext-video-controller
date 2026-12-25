import { onBeforeUnmount, ref, watch } from 'vue'
import type { Settings } from '~/shared/settings'
import { createDefaultSettings, normalizeSettings } from '~/shared/settings'
import { loadSettings, saveSettings, subscribeSettings } from '~/shared/storage'
import { setLanguage } from '~/shared/i18n'

export function applyDocumentPreferences(settings: Settings) {
  if (typeof document !== 'undefined')
    document.documentElement.dataset.theme = settings.feedback.theme
  setLanguage(settings.feedback.language)
}

export function useSettings() {
  const settings = ref<Settings>(createDefaultSettings())
  const loaded = ref(false)
  const saving = ref(false)
  const savedFlash = ref(false)

  let baseline = ''
  let saveTimer: ReturnType<typeof setTimeout> | undefined
  let flashTimer: ReturnType<typeof setTimeout> | undefined
  let disposed = false

  function adopt(next: Settings) {
    settings.value = next
    baseline = JSON.stringify(next)
    applyDocumentPreferences(next)
  }

  function flashSaved() {
    savedFlash.value = true
    clearTimeout(flashTimer)
    flashTimer = setTimeout(() => {
      savedFlash.value = false
    }, 1200)
  }

  async function persistNow() {
    clearTimeout(saveTimer)
    saveTimer = undefined
    if (disposed)
      return
    saving.value = true
    try {
      const saved = await saveSettings(settings.value)
      baseline = JSON.stringify(saved)
      flashSaved()
    }
    finally {
      saving.value = false
    }
  }

  loadSettings().then((loadedSettings) => {
    if (disposed)
      return
    adopt(loadedSettings)
    loaded.value = true
  })

  const unsubscribe = subscribeSettings((next) => {
    if (disposed)
      return
    adopt(next)
  })

  watch(settings, (value) => {
    if (!loaded.value)
      return
    const serialized = JSON.stringify(value)
    if (serialized === baseline)
      return
    baseline = serialized
    applyDocumentPreferences(value)
    clearTimeout(saveTimer)
    saveTimer = setTimeout(() => {
      persistNow()
    }, 180)
  }, { deep: true })

  async function saveImmediately() {
    await persistNow()
  }

  async function resetAllSettings() {
    const defaults = createDefaultSettings()
    settings.value = defaults
    await persistNow()
  }

  onBeforeUnmount(() => {
    disposed = true
    clearTimeout(saveTimer)
    clearTimeout(flashTimer)
    unsubscribe?.()
  })

  return {
    settings,
    loaded,
    saving,
    savedFlash,
    normalize: normalizeSettings,
    saveImmediately,
    resetAllSettings,
  }
}
