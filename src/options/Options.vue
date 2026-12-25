<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useSettings } from '~/composables/useSettings'
import ToggleSwitch from '~/components/ToggleSwitch.vue'
import NumberStepper from '~/components/NumberStepper.vue'
import KeyRecorder from '~/components/KeyRecorder.vue'
import { ACTION_DEFINITIONS, ACTION_GROUPS, ACTION_IDS, DEFAULT_SHORTCUTS, ONE_HAND_SHORTCUTS, findShortcutConflict, formatKeyToken, getKeyToken, getPresetShortcuts, isReservedShortcut, isValidShortcutToken } from '~/shared/shortcuts'
import type { ActionId, KeymapPreset } from '~/shared/shortcuts'
import type { SitePreference } from '~/shared/settings'
import { normalizeSitePattern, validateSettingsImport } from '~/shared/settings'
import { serializeSettings } from '~/shared/storage'
import type { MessageKey } from '~/shared/i18n'
import { locale, t } from '~/shared/i18n'
import { APP_VERSION, CHANGELOG } from '~/shared/changelog'

type Section = 'shortcuts' | 'behavior' | 'sites' | 'about'

const sections: Array<{ id: Section; labelKey: MessageKey }> = [
  { id: 'shortcuts', labelKey: 'options.nav.shortcuts' },
  { id: 'behavior', labelKey: 'options.nav.behavior' },
  { id: 'sites', labelKey: 'options.nav.sites' },
  { id: 'about', labelKey: 'options.nav.about' },
]

const presets: Array<{ id: KeymapPreset; labelKey: MessageKey }> = [
  { id: 'standard', labelKey: 'preset.standard' },
  { id: 'oneHand', labelKey: 'preset.oneHand' },
  { id: 'custom', labelKey: 'preset.custom' },
]

const { settings, saving, savedFlash, saveImmediately, resetAllSettings } = useSettings()
const activeSection = ref<Section>('shortcuts')

const shortcutGroups = computed(() => ACTION_GROUPS.map(group => ({
  ...group,
  actions: ACTION_DEFINITIONS.filter(action => action.group === group.id),
})))

function actionLabel(action: ActionId) {
  const definition = ACTION_DEFINITIONS.find(item => item.id === action)
  return definition ? t(definition.labelKey as MessageKey) : action
}

function keyLabel(token: string) {
  return token ? formatKeyToken(token, locale.value) : t('shortcuts.empty')
}

/* ---------------- shortcuts ---------------- */

const shortcutNotice = ref('')
const prefixRecording = ref(false)
const prefixError = ref('')

function applyPreset(preset: KeymapPreset) {
  shortcutNotice.value = ''
  if (preset === 'custom') {
    settings.value.keymapPreset = 'custom'
    return
  }
  const nextShortcuts = getPresetShortcuts(preset)
  if (settings.value.behavior.prefixMode
    && ACTION_IDS.some(id => nextShortcuts[id] === settings.value.behavior.prefixKey)) {
    prefixError.value = t('shortcuts.prefixConflict')
    return
  }
  prefixError.value = ''
  settings.value.keymapPreset = preset
  settings.value.shortcuts = nextShortcuts
}

function resetAllShortcuts() {
  applyPreset('standard')
}

function onShortcutChange(action: ActionId, token: string) {
  shortcutNotice.value = ''
  settings.value.shortcuts[action] = token
  settings.value.keymapPreset = 'custom'
}

function resetShortcut(action: ActionId) {
  shortcutNotice.value = ''
  const base = settings.value.keymapPreset === 'oneHand' ? ONE_HAND_SHORTCUTS : DEFAULT_SHORTCUTS
  const defaultToken = base[action]
  const conflict = findShortcutConflict(settings.value.shortcuts, action, defaultToken)
  if (conflict) {
    shortcutNotice.value = t('shortcuts.conflict', { action: actionLabel(conflict) })
    return
  }
  settings.value.shortcuts[action] = defaultToken
}

function stopPrefixRecord() {
  if (!prefixRecording.value)
    return
  prefixRecording.value = false
  window.removeEventListener('keydown', handlePrefixRecordKey, true)
}

function startPrefixRecord() {
  if (prefixRecording.value) {
    stopPrefixRecord()
    return
  }
  prefixError.value = ''
  prefixRecording.value = true
  window.addEventListener('keydown', handlePrefixRecordKey, true)
}

function handlePrefixRecordKey(event: KeyboardEvent) {
  event.preventDefault()
  event.stopImmediatePropagation()
  if (event.repeat)
    return
  if (event.key === 'Escape') {
    stopPrefixRecord()
    return
  }
  const token = getKeyToken(event)
  if (!token)
    return
  if (!isValidShortcutToken(token)) {
    prefixError.value = t('shortcuts.invalid')
    stopPrefixRecord()
    return
  }
  if (isReservedShortcut(token)) {
    prefixError.value = t('shortcuts.prefixReserved')
    stopPrefixRecord()
    return
  }
  if (ACTION_IDS.some(id => settings.value.shortcuts[id] === token)) {
    prefixError.value = t('shortcuts.prefixConflict')
    stopPrefixRecord()
    return
  }
  settings.value.behavior.prefixKey = token
  prefixError.value = ''
  stopPrefixRecord()
}

function onPrefixModeChange(value: boolean) {
  if (value) {
    const conflict = ACTION_IDS.find(id => settings.value.shortcuts[id] === settings.value.behavior.prefixKey)
    if (conflict) {
      prefixError.value = t('shortcuts.prefixConflict')
      return
    }
  }
  prefixError.value = ''
  settings.value.behavior.prefixMode = value
}

/* ---------------- behavior & feedback ---------------- */

const volumeStepPercent = computed({
  get: () => Math.round(settings.value.behavior.volumeStep * 100),
  set: (value: number) => {
    settings.value.behavior.volumeStep = Number((value / 100).toFixed(2))
  },
})

const subtitleOpacityPercent = computed({
  get: () => Math.round(settings.value.feedback.subtitleBackgroundOpacity * 100),
  set: (value: number) => {
    settings.value.feedback.subtitleBackgroundOpacity = Number((value / 100).toFixed(2))
  },
})

function resetHudPosition() {
  settings.value.feedback.hudPosition = null
}

/* ---------------- site rules & preferences ---------------- */

const newSite = ref('')
const siteError = ref('')

const siteEntries = computed(() => Object.entries(settings.value.sites)
  .sort(([a], [b]) => a.localeCompare(b)))

const prefEntries = computed(() => Object.entries(settings.value.sitePreferences)
  .sort((a, b) => b[1].updatedAt - a[1].updatedAt))

function addSiteRule() {
  const pattern = normalizeSitePattern(newSite.value)
  if (!pattern) {
    siteError.value = t('sites.invalid')
    return
  }
  if (settings.value.sites[pattern]) {
    siteError.value = t('sites.exists')
    return
  }
  settings.value.sites[pattern] = { disabled: true }
  newSite.value = ''
  siteError.value = ''
}

function updateSiteRule(pattern: string, disabled: boolean) {
  const rule = settings.value.sites[pattern]
  if (rule)
    rule.disabled = disabled
}

function removeSiteRule(pattern: string) {
  delete settings.value.sites[pattern]
}

function preferenceMeta(pref: SitePreference) {
  const parts = [
    `${pref.playbackRate.toFixed(2)}x`,
    `${Math.round(pref.volume * 100)}%`,
  ]
  if (pref.muted)
    parts.push(t('sites.prefsMuted'))
  return parts.join(' · ')
}

function clearSitePreference(host: string) {
  delete settings.value.sitePreferences[host]
}

function clearAllSitePreferences() {
  settings.value.sitePreferences = {}
}

/* ---------------- config import / export ---------------- */

const importInput = ref<HTMLInputElement | null>(null)
const configMessage = ref('')
const configError = ref(false)

function exportConfig() {
  const blob = new Blob([serializeSettings(settings.value)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'video-controller-settings.json'
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function pickImportFile() {
  importInput.value?.click()
}

async function handleImportFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file)
    return
  try {
    const raw = JSON.parse(await file.text())
    const result = validateSettingsImport(raw)
    if (!result.valid) {
      configMessage.value = t('about.importError', { detail: result.detail })
      configError.value = true
      return
    }
    settings.value = result.settings
    await saveImmediately()
    configMessage.value = t('about.importSuccess')
    configError.value = false
  }
  catch (error) {
    configMessage.value = t('about.importError', {
      detail: error instanceof Error ? error.message : 'invalid JSON',
    })
    configError.value = true
  }
}

const resetConfirming = ref(false)

async function handleResetAll() {
  await resetAllSettings()
  resetConfirming.value = false
  shortcutNotice.value = ''
  prefixError.value = ''
  configMessage.value = ''
}

const changelog = computed(() => CHANGELOG.map(entry => ({
  version: entry.version,
  date: entry.date,
  title: locale.value === 'zh-CN' ? entry.titleZh : entry.titleEn,
  notes: locale.value === 'zh-CN' ? entry.notesZh : entry.notesEn,
})))

onBeforeUnmount(() => {
  stopPrefixRecord()
})
</script>

<template>
  <main class="vc-options">
    <header class="vc-options__header">
      <div class="vc-row">
        <span class="vc-brand__mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="5" width="18" height="14" rx="4" />
            <path d="M10 9.5 15 12l-5 2.5z" fill="currentColor" stroke="none" />
          </svg>
        </span>
        <div>
          <h1 class="vc-options__title">
            {{ t('options.title') }}
          </h1>
          <p class="vc-options__subtitle">
            {{ t('app.tagline') }}
          </p>
        </div>
      </div>
      <div
        class="vc-save-state"
        :class="{ 'vc-save-state--saved': savedFlash }"
        role="status"
        aria-live="polite"
      >
        {{ saving ? t('options.saving') : savedFlash ? t('common.saved') : t('options.autoSave') }}
      </div>
    </header>

    <div class="vc-options__layout">
      <nav class="vc-sidebar" :aria-label="t('options.title')">
        <button
          v-for="section in sections"
          :key="section.id"
          type="button"
          class="vc-nav-item"
          :class="{ 'vc-nav-item--active': activeSection === section.id }"
          :aria-current="activeSection === section.id ? 'page' : undefined"
          @click="activeSection = section.id"
        >
          {{ t(section.labelKey) }}
        </button>
      </nav>

      <div class="vc-content">
        <!-- 快捷键 -->
        <section v-if="activeSection === 'shortcuts'">
          <h2 class="vc-panel-title">
            {{ t('shortcuts.title') }}
          </h2>
          <p class="vc-panel-desc">
            {{ t('shortcuts.desc') }}
          </p>

          <div class="vc-card">
            <div class="vc-shortcut-toolbar">
              <div class="vc-row">
                <span class="vc-label">{{ t('shortcuts.preset') }}</span>
                <div class="vc-preset-group" role="group" :aria-label="t('shortcuts.preset')">
                  <button
                    v-for="preset in presets"
                    :key="preset.id"
                    type="button"
                    class="vc-preset-btn"
                    :class="{ 'vc-preset-btn--active': settings.keymapPreset === preset.id }"
                    :aria-pressed="settings.keymapPreset === preset.id"
                    @click="applyPreset(preset.id)"
                  >
                    {{ t(preset.labelKey) }}
                  </button>
                </div>
              </div>
              <button type="button" class="vc-btn vc-btn--small vc-btn--ghost" @click="resetAllShortcuts">
                {{ t('shortcuts.resetAll') }}
              </button>
            </div>

            <div class="vc-field-row">
              <div class="vc-field-row__info">
                <div class="vc-label">
                  {{ t('shortcuts.prefixMode') }}
                </div>
                <p class="vc-desc">
                  {{ t('shortcuts.prefixModeDesc') }}
                </p>
              </div>
              <div class="vc-field-row__control">
                <button
                  type="button"
                  class="vc-key-btn"
                  :class="{ 'vc-key-btn--recording': prefixRecording }"
                  @click="startPrefixRecord"
                >
                  <span v-if="prefixRecording" class="vc-key-btn__recording">{{ t('shortcuts.recording') }}</span>
                  <kbd v-else class="vc-kbd">{{ keyLabel(settings.behavior.prefixKey) }}</kbd>
                </button>
                <ToggleSwitch
                  :model-value="settings.behavior.prefixMode"
                  :label="t('shortcuts.prefixMode')"
                  @update:model-value="onPrefixModeChange"
                />
              </div>
            </div>
            <p v-if="prefixError" class="vc-warning-text" role="alert">
              {{ prefixError }}
            </p>
          </div>

          <p v-if="shortcutNotice" class="vc-warning-text" role="alert" style="margin: 10px 0 0;">
            {{ shortcutNotice }}
          </p>

          <div
            v-for="group in shortcutGroups"
            :key="group.id"
            class="vc-card vc-shortcut-group"
          >
            <h3 class="vc-shortcut-group__title">
              {{ t(group.labelKey as MessageKey) }}
            </h3>
            <div
              v-for="action in group.actions"
              :key="action.id"
              class="vc-shortcut-row"
            >
              <div class="vc-shortcut-row__info">
                <div class="vc-shortcut-row__label">
                  {{ t(action.labelKey as MessageKey) }}
                </div>
                <p v-if="action.descKey" class="vc-desc">
                  {{ t(action.descKey as MessageKey) }}
                </p>
              </div>
              <div class="vc-shortcut-row__actions">
                <KeyRecorder
                  :action="action.id"
                  :model-value="settings.shortcuts[action.id]"
                  :shortcuts="settings.shortcuts"
                  :prefix-mode="settings.behavior.prefixMode"
                  :prefix-key="settings.behavior.prefixKey"
                  @change="token => onShortcutChange(action.id, token)"
                />
                <button
                  type="button"
                  class="vc-icon-btn"
                  :title="t('shortcuts.resetOne')"
                  :aria-label="t('shortcuts.resetOne')"
                  @click="resetShortcut(action.id)"
                >
                  ↺
                </button>
              </div>
            </div>
          </div>
          <p class="vc-desc" style="margin-top: 12px;">
            {{ t('shortcuts.changedPresetHint') }}
          </p>
        </section>

        <!-- 行为与反馈 -->
        <section v-else-if="activeSection === 'behavior'">
          <h2 class="vc-panel-title">
            {{ t('behavior.title') }}
          </h2>
          <p class="vc-panel-desc">
            {{ t('behavior.rememberDesc') }}
          </p>

          <div class="vc-card">
            <div class="vc-field-row">
              <div class="vc-field-row__info">
                <div class="vc-label">
                  {{ t('behavior.seekStep') }}
                </div>
              </div>
              <div class="vc-field-row__control">
                <NumberStepper
                  v-model="settings.behavior.seekStep"
                  :min="1"
                  :max="120"
                  :step="1"
                  :aria-label="t('behavior.seekStep')"
                  :unit="t('common.seconds')"
                />
              </div>
            </div>
            <div class="vc-field-row">
              <div class="vc-field-row__info">
                <div class="vc-label">
                  {{ t('behavior.volumeStep') }}
                </div>
              </div>
              <div class="vc-field-row__control">
                <NumberStepper
                  v-model="volumeStepPercent"
                  :min="1"
                  :max="100"
                  :step="5"
                  :aria-label="t('behavior.volumeStep')"
                  unit="%"
                />
              </div>
            </div>
            <div class="vc-field-row">
              <div class="vc-field-row__info">
                <div class="vc-label">
                  {{ t('behavior.speedStep') }}
                </div>
              </div>
              <div class="vc-field-row__control">
                <NumberStepper
                  v-model="settings.behavior.speedStep"
                  :min="0.05"
                  :max="2"
                  :step="0.05"
                  :precision="2"
                  :aria-label="t('behavior.speedStep')"
                  unit="x"
                />
              </div>
            </div>
            <div class="vc-field-row">
              <div class="vc-field-row__info">
                <div class="vc-label">
                  {{ t('behavior.remember') }}
                </div>
                <p class="vc-desc">
                  {{ t('behavior.rememberDesc') }}
                </p>
              </div>
              <div class="vc-field-row__control">
                <ToggleSwitch
                  v-model="settings.behavior.rememberSitePreferences"
                  :label="t('behavior.remember')"
                />
              </div>
            </div>
          </div>

          <div class="vc-card" style="margin-top: 16px;">
            <h3 class="vc-card__title" style="margin-bottom: 8px;">
              {{ t('feedback.title') }}
            </h3>
            <div class="vc-field-row">
              <div class="vc-field-row__info">
                <div class="vc-label">
                  {{ t('feedback.toast') }}
                </div>
              </div>
              <div class="vc-field-row__control">
                <ToggleSwitch v-model="settings.feedback.toastEnabled" :label="t('feedback.toast')" />
              </div>
            </div>
            <div class="vc-field-row">
              <div class="vc-field-row__info">
                <div class="vc-label">
                  {{ t('feedback.toastDuration') }}
                </div>
              </div>
              <div class="vc-field-row__control">
                <NumberStepper
                  v-model="settings.feedback.toastDuration"
                  :min="300"
                  :max="10000"
                  :step="100"
                  :aria-label="t('feedback.toastDuration')"
                  :unit="t('feedback.ms')"
                />
              </div>
            </div>
            <div class="vc-field-row">
              <div class="vc-field-row__info">
                <div class="vc-label">
                  {{ t('feedback.toastPosition') }}
                </div>
              </div>
              <div class="vc-field-row__control">
                <select v-model="settings.feedback.toastPosition" class="vc-select" style="width: 148px;">
                  <option value="top-center">
                    {{ t('feedback.positionTopCenter') }}
                  </option>
                  <option value="bottom-right">
                    {{ t('feedback.positionBottomRight') }}
                  </option>
                </select>
              </div>
            </div>
            <div class="vc-field-row">
              <div class="vc-field-row__info">
                <div class="vc-label">
                  {{ t('feedback.outline') }}
                </div>
              </div>
              <div class="vc-field-row__control">
                <ToggleSwitch v-model="settings.feedback.outlineEnabled" :label="t('feedback.outline')" />
              </div>
            </div>
            <div class="vc-field-row">
              <div class="vc-field-row__info">
                <div class="vc-label">
                  {{ t('feedback.outlineColor') }}
                </div>
              </div>
              <div class="vc-field-row__control">
                <input
                  v-model="settings.feedback.outlineColor"
                  class="vc-color-input"
                  type="color"
                  :aria-label="t('feedback.outlineColor')"
                >
                <span class="vc-color-hex">{{ settings.feedback.outlineColor }}</span>
              </div>
            </div>
            <div class="vc-field-row">
              <div class="vc-field-row__info">
                <div class="vc-label">
                  {{ t('feedback.theme') }}
                </div>
              </div>
              <div class="vc-field-row__control">
                <select v-model="settings.feedback.theme" class="vc-select" style="width: 120px;">
                  <option value="dark">
                    {{ t('feedback.themeDark') }}
                  </option>
                  <option value="light">
                    {{ t('feedback.themeLight') }}
                  </option>
                </select>
              </div>
            </div>
            <div class="vc-field-row">
              <div class="vc-field-row__info">
                <div class="vc-label">
                  {{ t('feedback.language') }}
                </div>
              </div>
              <div class="vc-field-row__control">
                <select v-model="settings.feedback.language" class="vc-select" style="width: 148px;">
                  <option value="auto">
                    {{ t('feedback.languageAuto') }}
                  </option>
                  <option value="zh-CN">
                    {{ t('feedback.languageZh') }}
                  </option>
                  <option value="en">
                    {{ t('feedback.languageEn') }}
                  </option>
                </select>
              </div>
            </div>
            <div class="vc-field-row">
              <div class="vc-field-row__info">
                <div class="vc-label">
                  {{ t('feedback.hudReset') }}
                </div>
              </div>
              <div class="vc-field-row__control">
                <button type="button" class="vc-btn vc-btn--small vc-btn--ghost" @click="resetHudPosition">
                  {{ t('common.reset') }}
                </button>
              </div>
            </div>
          </div>

          <div class="vc-card" style="margin-top: 16px;">
            <h3 class="vc-card__title" style="margin-bottom: 8px;">
              {{ t('feedback.subtitleTitle') }}
            </h3>
            <div class="vc-field-row">
              <div class="vc-field-row__info">
                <div class="vc-label">
                  {{ t('feedback.subtitleFontSize') }}
                </div>
              </div>
              <div class="vc-field-row__control">
                <NumberStepper
                  v-model="settings.feedback.subtitleFontSize"
                  :min="12"
                  :max="96"
                  :step="2"
                  :aria-label="t('feedback.subtitleFontSize')"
                  :unit="t('feedback.px')"
                />
              </div>
            </div>
            <div class="vc-field-row">
              <div class="vc-field-row__info">
                <div class="vc-label">
                  {{ t('feedback.subtitleColor') }}
                </div>
              </div>
              <div class="vc-field-row__control">
                <input
                  v-model="settings.feedback.subtitleColor"
                  class="vc-color-input"
                  type="color"
                  :aria-label="t('feedback.subtitleColor')"
                >
                <span class="vc-color-hex">{{ settings.feedback.subtitleColor }}</span>
              </div>
            </div>
            <div class="vc-field-row">
              <div class="vc-field-row__info">
                <div class="vc-label">
                  {{ t('feedback.subtitleBackground') }}
                </div>
              </div>
              <div class="vc-field-row__control">
                <input
                  v-model="settings.feedback.subtitleBackground"
                  class="vc-color-input"
                  type="color"
                  :aria-label="t('feedback.subtitleBackground')"
                >
                <span class="vc-color-hex">{{ settings.feedback.subtitleBackground }}</span>
              </div>
            </div>
            <div class="vc-field-row">
              <div class="vc-field-row__info">
                <div class="vc-label">
                  {{ t('feedback.subtitleOpacity') }}
                </div>
              </div>
              <div class="vc-field-row__control">
                <NumberStepper
                  v-model="subtitleOpacityPercent"
                  :min="0"
                  :max="100"
                  :step="5"
                  :aria-label="t('feedback.subtitleOpacity')"
                  unit="%"
                />
              </div>
            </div>
          </div>
        </section>

        <!-- 站点规则 -->
        <section v-else-if="activeSection === 'sites'">
          <h2 class="vc-panel-title">
            {{ t('sites.title') }}
          </h2>
          <p class="vc-panel-desc">
            {{ t('sites.desc') }}
          </p>

          <div class="vc-card">
            <div class="vc-site-add">
              <input
                v-model="newSite"
                class="vc-input"
                type="text"
                :placeholder="t('sites.placeholder')"
                :aria-label="t('sites.placeholder')"
                @keydown.enter="addSiteRule"
              >
              <button type="button" class="vc-btn vc-btn--primary" @click="addSiteRule">
                {{ t('sites.add') }}
              </button>
            </div>
            <p v-if="siteError" class="vc-warning-text" role="alert">
              {{ siteError }}
            </p>
            <p v-if="!siteEntries.length" class="vc-empty">
              {{ t('sites.empty') }}
            </p>
            <ul v-else class="vc-site-list">
              <li v-for="[pattern, rule] in siteEntries" :key="pattern" class="vc-site-item">
                <span class="vc-site-item__domain">{{ pattern }}</span>
                <div class="vc-row">
                  <span class="vc-desc" style="margin: 0;">{{ t('sites.disabledLabel') }}</span>
                  <ToggleSwitch
                    :model-value="rule.disabled"
                    :label="`${t('sites.disabledLabel')}: ${pattern}`"
                    @update:model-value="value => updateSiteRule(pattern, value)"
                  />
                  <button
                    type="button"
                    class="vc-icon-btn"
                    :title="t('sites.remove')"
                    :aria-label="`${t('sites.remove')}: ${pattern}`"
                    @click="removeSiteRule(pattern)"
                  >
                    ×
                  </button>
                </div>
              </li>
            </ul>
          </div>

          <div class="vc-card" style="margin-top: 16px;">
            <div class="vc-row vc-row--between" style="margin-bottom: 8px;">
              <h3 class="vc-card__title">
                {{ t('sites.prefsTitle') }}
              </h3>
              <button
                v-if="prefEntries.length"
                type="button"
                class="vc-btn vc-btn--small vc-btn--ghost"
                @click="clearAllSitePreferences"
              >
                {{ t('sites.prefClearAll') }}
              </button>
            </div>
            <p v-if="!prefEntries.length" class="vc-empty">
              {{ t('sites.prefsEmpty') }}
            </p>
            <ul v-else class="vc-site-list">
              <li v-for="[host, pref] in prefEntries" :key="host" class="vc-pref-item">
                <span class="vc-site-item__domain">{{ host }}</span>
                <div class="vc-row">
                  <span class="vc-pref-item__meta">{{ preferenceMeta(pref) }}</span>
                  <button
                    type="button"
                    class="vc-btn vc-btn--small vc-btn--ghost"
                    @click="clearSitePreference(host)"
                  >
                    {{ t('sites.prefClear') }}
                  </button>
                </div>
              </li>
            </ul>
          </div>
        </section>

        <!-- 关于 -->
        <section v-else-if="activeSection === 'about'">
          <h2 class="vc-panel-title">
            {{ t('about.title') }}
          </h2>
          <p class="vc-panel-desc">
            {{ t('about.description') }}
          </p>

          <div class="vc-card">
            <div class="vc-field-row">
              <div class="vc-field-row__info">
                <div class="vc-label">
                  {{ t('app.name') }}
                </div>
                <p class="vc-desc">
                  {{ t('app.tagline') }}
                </p>
              </div>
              <div class="vc-field-row__control">
                <span class="vc-badge">{{ t('about.version', { version: APP_VERSION }) }}</span>
              </div>
            </div>
            <div class="vc-field-row">
              <div class="vc-field-row__info">
                <div class="vc-label">
                  {{ t('about.privacyTitle') }}
                </div>
                <p class="vc-desc">
                  {{ t('about.privacy') }}
                </p>
                <p class="vc-desc">
                  {{ t('about.permissions') }}
                </p>
              </div>
            </div>
          </div>

          <div class="vc-card" style="margin-top: 16px;">
            <h3 class="vc-card__title">
              {{ t('about.configTitle') }}
            </h3>
            <p class="vc-card__desc">
              {{ t('about.configDesc') }}
            </p>
            <div class="vc-panel-actions">
              <button type="button" class="vc-btn vc-btn--small" @click="exportConfig">
                {{ t('about.exportConfig') }}
              </button>
              <button type="button" class="vc-btn vc-btn--small" @click="pickImportFile">
                {{ t('about.importConfig') }}
              </button>
              <input
                ref="importInput"
                type="file"
                accept="application/json,.json"
                style="display: none;"
                @change="handleImportFile"
              >
            </div>
            <p
              v-if="configMessage"
              class="vc-inline-msg"
              :class="{ 'vc-inline-msg--warning': configError }"
              role="status"
              style="margin-top: 8px;"
            >
              {{ configMessage }}
            </p>
          </div>

          <div class="vc-card" style="margin-top: 16px;">
            <h3 class="vc-card__title" style="margin-bottom: 4px;">
              {{ t('about.changelog') }}
            </h3>
            <ul class="vc-changelog">
              <li v-for="entry in changelog" :key="entry.version" class="vc-changelog__item">
                <div class="vc-changelog__head">
                  <span>v{{ entry.version }}</span>
                  <span class="vc-changelog__date">{{ entry.date }}</span>
                  <span class="vc-muted" style="font-weight: 400;">{{ entry.title }}</span>
                </div>
                <ul class="vc-changelog__list">
                  <li v-for="note in entry.notes" :key="note">
                    {{ note }}
                  </li>
                </ul>
              </li>
            </ul>
          </div>

          <div class="vc-panel-actions">
            <button
              v-if="!resetConfirming"
              type="button"
              class="vc-btn vc-btn--danger"
              @click="resetConfirming = true"
            >
              {{ t('about.resetAll') }}
            </button>
            <div v-else class="vc-row" role="alertdialog" :aria-label="t('about.resetAll')">
              <span class="vc-desc" style="margin: 0;">{{ t('about.resetConfirm') }}</span>
              <button type="button" class="vc-btn vc-btn--small vc-btn--danger" @click="handleResetAll">
                {{ t('common.reset') }}
              </button>
              <button type="button" class="vc-btn vc-btn--small vc-btn--ghost" @click="resetConfirming = false">
                {{ t('common.cancel') }}
              </button>
            </div>
          </div>
          <p class="vc-about-footer">
            {{ t('popup.footer') }} · v{{ APP_VERSION }}
          </p>
        </section>
      </div>
    </div>
  </main>
</template>
