<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import type { ActionId, ShortcutMap } from '~/shared/shortcuts'
import {
  ACTION_DEFINITIONS,
  findShortcutConflict,
  formatKeyToken,
  getKeyToken,
  isReservedShortcut,
  isValidShortcutToken,
} from '~/shared/shortcuts'
import type { LocalizedMessage, MessageKey } from '~/shared/i18n'
import { locale, messageText, t } from '~/shared/i18n'

const props = defineProps<{
  action: ActionId
  modelValue: string
  shortcuts: ShortcutMap
  prefixMode: boolean
  prefixKey: string
}>()

const emit = defineEmits<{
  (event: 'change', token: string): void
}>()

const recording = ref(false)
const error = ref<LocalizedMessage | null>(null)

const label = computed(() => {
  if (recording.value)
    return t('shortcuts.recording')
  if (!props.modelValue)
    return t('shortcuts.empty')
  return formatKeyToken(props.modelValue, locale.value)
})

function stopRecording() {
  recording.value = false
  window.removeEventListener('keydown', handleRecordKey, true)
}

function startRecording() {
  if (recording.value) {
    stopRecording()
    return
  }
  error.value = null
  recording.value = true
  window.addEventListener('keydown', handleRecordKey, true)
}

function definitionKey(action: ActionId): MessageKey {
  const definition = ACTION_DEFINITIONS.find(item => item.id === action)
  return definition ? definition.labelKey as MessageKey : 'common.unknown'
}

function handleRecordKey(event: KeyboardEvent) {
  event.preventDefault()
  event.stopImmediatePropagation()

  if (event.repeat)
    return

  if (event.key === 'Escape') {
    stopRecording()
    return
  }

  const token = getKeyToken(event)
  if (!token)
    return

  if (!isValidShortcutToken(token)) {
    error.value = { key: 'shortcuts.invalid' }
    stopRecording()
    return
  }

  if (isReservedShortcut(token)) {
    error.value = { key: 'shortcuts.reserved' }
    stopRecording()
    return
  }

  if (props.prefixMode && token === props.prefixKey) {
    error.value = { key: 'shortcuts.prefixConflict' }
    stopRecording()
    return
  }

  const conflictAction = findShortcutConflict(props.shortcuts, props.action, token)
  if (conflictAction) {
    error.value = { key: 'shortcuts.conflict', params: { action: { key: definitionKey(conflictAction) } } }
    stopRecording()
    return
  }

  error.value = null
  stopRecording()
  emit('change', token)
}

onBeforeUnmount(stopRecording)
</script>

<template>
  <div class="vc-key-recorder">
    <button
      type="button"
      class="vc-key-btn"
      :class="{ 'vc-key-btn--recording': recording }"
      :aria-label="recording ? t('shortcuts.recording') : `${t('shortcuts.recordHint')}: ${label}`"
      :aria-pressed="recording"
      @click="startRecording"
    >
      <span v-if="recording" class="vc-key-btn__recording">
        <span class="vc-key-btn__dot" aria-hidden="true" />
        {{ label }}
      </span>
      <kbd v-else class="vc-kbd" :class="{ 'vc-kbd--empty': !modelValue }">{{ label }}</kbd>
    </button>
    <p v-if="error" class="vc-key-recorder__error" role="alert">
      {{ messageText(error) }}
    </p>
  </div>
</template>
