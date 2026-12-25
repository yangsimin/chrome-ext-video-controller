<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useSettings } from '~/composables/useSettings'
import ToggleSwitch from '~/components/ToggleSwitch.vue'
import KeyCap from '~/components/KeyCap.vue'
import AppIcon from '~/components/AppIcon.vue'
import BrandMark from '~/components/BrandMark.vue'
import type { ContentStatus } from '~/contentScripts/bridge'
import { CONTENT_MESSAGE_TYPES } from '~/contentScripts/bridge'
import { APP_VERSION, getVersionChangelog } from '~/shared/changelog'
import { isSiteDisabled } from '~/shared/settings'
import { mutateSettings } from '~/shared/storage'
import type { MessageKey } from '~/shared/i18n'
import { locale, t } from '~/shared/i18n'
import type { ActionId } from '~/shared/shortcuts'
import { formatKeyToken } from '~/shared/shortcuts'

const QUICK_ACTIONS: ActionId[] = [
  'playPause',
  'fullscreen',
  'seekBack',
  'seekForward',
  'speedDown',
  'speedUp',
  'volumeDown',
  'volumeUp',
  'mute',
  'help',
]

const { settings, loaded } = useSettings()

const tabId = ref<number | null>(null)
const hostname = ref('')
const supported = ref(false)
const status = ref<ContentStatus | null>(null)
const statusLoading = ref(true)
const statusError = ref(false)
const feedback = ref('')

const masterEnabled = computed({
  get: () => settings.value.enabled,
  set: (value: boolean) => {
    mutateSettings((draft) => {
      draft.enabled = value
    })
  },
})

const siteEnabled = computed({
  get: () => Boolean(hostname.value) && !isSiteDisabled(settings.value, hostname.value),
  set: (value: boolean) => {
    if (!hostname.value)
      return
    mutateSettings((draft) => {
      const host = hostname.value
      delete draft.sites[host]
      const disabledByOtherRule = isSiteDisabled({ ...draft, sites: { ...draft.sites } }, host)
      if (!value || disabledByOtherRule)
        draft.sites[host] = { disabled: !value }
    })
  },
})

const bannerMode = computed<'welcome' | 'update' | null>(() => {
  if (!loaded.value)
    return null
  if (!settings.value.onboarding.dismissed)
    return 'welcome'
  if (settings.value.onboarding.lastSeenVersion !== APP_VERSION)
    return 'update'
  return null
})

const quickActions = computed(() => QUICK_ACTIONS.map((id) => {
  const labelKeys: Record<ActionId, string> = {
    playPause: 'action.playPause',
    fullscreen: 'action.fullscreen',
    seekBack: 'action.seekBack',
    seekForward: 'action.seekForward',
    speedDown: 'action.speedDown',
    speedUp: 'action.speedUp',
    volumeDown: 'action.volumeDown',
    volumeUp: 'action.volumeUp',
    mute: 'action.mute',
    help: 'action.help',
    seekBackLarge: 'action.seekBackLarge',
    seekForwardLarge: 'action.seekForwardLarge',
    speedReset: 'action.speedReset',
    frameBack: 'action.frameBack',
    frameForward: 'action.frameForward',
    previousVideo: 'action.previousVideo',
    nextVideo: 'action.nextVideo',
    pictureInPicture: 'action.pictureInPicture',
    toggleLoop: 'action.toggleLoop',
    markA: 'action.markA',
    markB: 'action.markB',
    clearAB: 'action.clearAB',
    screenshot: 'action.screenshot',
    copyTimestamp: 'action.copyTimestamp',
    toggleSubtitles: 'action.toggleSubtitles',
    cycleAudioTrack: 'action.cycleAudioTrack',
    toggleTempDisable: 'action.toggleTempDisable',
  }
  return { id, labelKey: labelKeys[id], token: settings.value.shortcuts[id] }
}))

const welcomeBody = computed(() => t('onboarding.welcomeBody', {
  key: formatKeyToken(settings.value.shortcuts.help, locale.value),
}))

const quickMoreText = computed(() => t('popup.quickMore', {
  key: formatKeyToken(settings.value.shortcuts.help, locale.value),
}))

const helpTokenLabel = computed(() => formatKeyToken(settings.value.shortcuts.help, locale.value))

const updateNotes = computed(() => {
  const entry = getVersionChangelog(APP_VERSION)
  if (!entry)
    return []
  return locale.value === 'zh-CN' ? entry.notesZh : entry.notesEn
})

const statusText = computed(() => {
  if (!loaded.value || statusLoading.value)
    return t('popup.loading')
  if (!supported.value)
    return t('popup.unsupportedPage')
  if (!settings.value.enabled)
    return t('popup.extensionOff')
  if (isSiteDisabled(settings.value, hostname.value))
    return t('popup.disabledSite')
  if (statusError.value)
    return t('popup.connectFailed')
  if (status.value?.tempDisabled)
    return t('popup.tempDisabled')
  if ((status.value?.videoCount ?? 0) > 0)
    return t('popup.videoCount', { count: status.value?.videoCount ?? 0 })
  return t('popup.noVideos')
})

const statusTone = computed(() => {
  if (!loaded.value || statusLoading.value || !supported.value)
    return 'muted'
  if (!settings.value.enabled || isSiteDisabled(settings.value, hostname.value) || statusError.value || status.value?.tempDisabled)
    return 'warning'
  if ((status.value?.videoCount ?? 0) > 0)
    return 'success'
  return 'muted'
})

const selectedMeta = computed(() => {
  if (statusTone.value !== 'success' || !status.value)
    return ''
  const total = status.value.videoCount
  if (total <= 0)
    return ''
  const index = Math.min(Math.max(status.value.selectedIndex + 1, 1), total)
  return t('popup.selectedMeta', { index, total })
})

const emptyHint = computed(() => {
  if (statusTone.value !== 'muted' || !loaded.value || !supported.value || !settings.value.enabled || statusError.value)
    return ''
  if (!status.value || status.value.videoCount > 0)
    return ''
  return t('popup.emptyHint')
})

const siteControlDisabled = computed(() => !loaded.value || !supported.value || !settings.value.enabled)

function dismissOnboarding() {
  mutateSettings((draft) => {
    draft.onboarding.dismissed = true
    draft.onboarding.lastSeenVersion = APP_VERSION
  })
}

async function refreshStatus() {
  if (!supported.value || tabId.value === null) {
    statusLoading.value = false
    return
  }
  statusLoading.value = true
  statusError.value = false
  try {
    const response = await browser.tabs.sendMessage(
      tabId.value,
      { type: CONTENT_MESSAGE_TYPES.getStatus },
      { frameId: 0 },
    ) as ContentStatus
    status.value = response
  }
  catch {
    status.value = null
    statusError.value = true
  }
  finally {
    statusLoading.value = false
  }
}

async function openHelp() {
  if (tabId.value === null || !supported.value)
    return
  try {
    const response = await browser.tabs.sendMessage(
      tabId.value,
      { type: CONTENT_MESSAGE_TYPES.showHelp },
      { frameId: 0 },
    ) as { ok?: boolean } | undefined
    if (response?.ok) {
      feedback.value = t('popup.helpSent')
      await refreshStatus()
    }
    else {
      feedback.value = t('popup.connectFailed')
    }
  }
  catch {
    feedback.value = t('popup.connectFailed')
  }
}

function openOptions() {
  browser.runtime.openOptionsPage().catch(() => {})
}

onMounted(async () => {
  try {
    const tabs = await browser.tabs.query({ active: true, currentWindow: true })
    const tab = tabs[0]
    if (!tab || tab.id === undefined) {
      statusLoading.value = false
      return
    }
    tabId.value = tab.id
    if (tab.url) {
      try {
        const url = new URL(tab.url)
        if (url.protocol === 'http:' || url.protocol === 'https:') {
          hostname.value = url.hostname.toLowerCase()
          supported.value = true
        }
      }
      catch {
        supported.value = false
      }
    }
  }
  catch {
    supported.value = false
  }
  await refreshStatus()
})
</script>

<template>
  <main class="vc-popup">
    <header class="vc-masthead">
      <div class="vc-masthead__brand">
        <BrandMark :size="30" />
        <div>
          <div class="vc-masthead__name">
            {{ t('app.name') }}
          </div>
          <div class="vc-masthead__meta">
            v{{ APP_VERSION }}
          </div>
        </div>
      </div>
      <ToggleSwitch
        v-model="masterEnabled"
        :label="t('popup.masterSwitch')"
        :disabled="!loaded"
      />
    </header>

    <section v-if="bannerMode" class="vc-note" role="note">
      <div class="vc-note__body">
        <template v-if="bannerMode === 'welcome'">
          <p class="vc-note__title">
            <span class="vc-note__mark">{{ t('onboarding.welcomeTitle') }}</span>
          </p>
          <p class="vc-note__text">
            {{ welcomeBody }}
          </p>
        </template>
        <template v-else>
          <p class="vc-note__title">
            <span class="vc-note__mark">{{ t('onboarding.updateTitle', { version: APP_VERSION }) }}</span>
          </p>
          <ul class="vc-note__list">
            <li v-for="note in updateNotes" :key="note">
              {{ note }}
            </li>
          </ul>
        </template>
      </div>
      <button
        type="button"
        class="vc-note__dismiss"
        :aria-label="t('onboarding.dismiss')"
        :title="t('onboarding.dismiss')"
        @click="dismissOnboarding"
      >
        <AppIcon name="close" :size="14" />
      </button>
    </section>

    <div class="vc-popup__body">
      <section class="vc-card vc-status">
        <div class="vc-status__head">
          <span class="vc-meta-label">{{ t('popup.statusTitle') }}</span>
          <span class="vc-domain" :title="hostname">
            {{ hostname || '—' }}
          </span>
        </div>
        <div class="vc-status__main">
          <span
            class="vc-status__dot"
            :class="`vc-status__dot--${statusTone}`"
            aria-hidden="true"
          />
          <p
            class="vc-status__text"
            :class="{
              'vc-status__text--warning': statusTone === 'warning',
              'vc-status__text--muted': statusTone === 'muted',
            }"
            role="status"
            aria-live="polite"
          >
            {{ statusText }}
          </p>
        </div>
        <p v-if="selectedMeta" class="vc-status__sub vc-status__sub--mono">
          {{ selectedMeta }}
        </p>
        <p v-else-if="emptyHint" class="vc-status__sub">
          {{ emptyHint }}
        </p>
        <div class="vc-status__site">
          <span class="vc-label">{{ t('popup.siteEnable') }}</span>
          <ToggleSwitch
            v-model="siteEnabled"
            :label="t('popup.siteEnable')"
            :disabled="siteControlDisabled"
          />
        </div>
      </section>

      <div class="vc-actions-row">
        <button
          type="button"
          class="vc-btn vc-btn--primary"
          :disabled="!supported"
          @click="openHelp"
        >
          <span>{{ t('popup.openHelp') }}</span>
          <kbd class="vc-kbd vc-kbd--on-strong">{{ helpTokenLabel }}</kbd>
        </button>
        <button type="button" class="vc-btn vc-btn--secondary" @click="openOptions">
          <AppIcon name="settings" :size="15" />
          <span>{{ t('popup.openOptions') }}</span>
        </button>
      </div>

      <section class="vc-card vc-quick">
        <div class="vc-quick__head">
          <h2 class="vc-quick__title">
            {{ t('popup.quickTitle') }}
          </h2>
          <span class="vc-quick__count">{{ String(quickActions.length).padStart(2, '0') }}</span>
        </div>
        <ul class="vc-quick-list">
          <li v-for="item in quickActions" :key="item.id" class="vc-quick-item">
            <span class="vc-quick-item__label">{{ t(item.labelKey as MessageKey) }}</span>
            <KeyCap :token="item.token" />
          </li>
        </ul>
        <p class="vc-quick__foot">
          {{ quickMoreText }}
        </p>
      </section>

      <p v-if="feedback" class="vc-alert vc-alert--success" role="status">
        {{ feedback }}
      </p>
    </div>

    <footer class="vc-popup__footer">
      <span>{{ t('popup.footer') }}</span>
      <span class="vc-popup__footer-ver">v{{ APP_VERSION }}</span>
    </footer>
  </main>
</template>
