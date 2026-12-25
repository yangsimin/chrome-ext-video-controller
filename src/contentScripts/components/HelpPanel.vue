<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import type { Settings } from '~/shared/settings'
import type { MessageKey } from '~/shared/i18n'
import { locale, t } from '~/shared/i18n'
import { ACTION_DEFINITIONS, ACTION_GROUPS, formatKeyToken } from '~/shared/shortcuts'

defineProps<{
  settings: Settings
}>()

defineEmits<{ (event: 'close'): void }>()

const closeBtn = ref<HTMLButtonElement | null>(null)

const groups = computed(() => ACTION_GROUPS.map(group => ({
  ...group,
  actions: ACTION_DEFINITIONS.filter(action => action.group === group.id),
})))

function keyLabel(token: string) {
  return token ? formatKeyToken(token, locale.value) : t('shortcuts.empty')
}

onMounted(() => {
  closeBtn.value?.focus()
})
</script>

<template>
  <div
    class="vc-help-backdrop"
    role="dialog"
    aria-modal="true"
    :aria-label="t('help.title')"
    @click.self="$emit('close')"
  >
    <div class="vc-help-panel">
      <div class="vc-help-header">
        <div>
          <h2 class="vc-help-title">
            {{ t('help.title') }}
          </h2>
          <p class="vc-help-subtitle">
            {{ t('help.subtitle') }}
          </p>
        </div>
        <button
          ref="closeBtn"
          type="button"
          class="vc-help-close"
          :aria-label="t('common.close')"
          @click="$emit('close')"
        >
          ×
        </button>
      </div>

      <div class="vc-help-groups">
        <section
          v-for="group in groups"
          :key="group.id"
          class="vc-help-group"
        >
          <h3 class="vc-help-group-title">
            {{ t(group.labelKey as MessageKey) }}
          </h3>
          <div
            v-for="action in group.actions"
            :key="action.id"
            class="vc-help-row"
          >
            <span class="vc-help-row__label">{{ t(action.labelKey as MessageKey) }}</span>
            <kbd class="vc-help-row__key">{{ keyLabel(settings.shortcuts[action.id]) }}</kbd>
          </div>
        </section>
      </div>

      <div class="vc-help-footer">
        <p v-if="settings.behavior.prefixMode">
          {{ t('help.prefixHint', { key: keyLabel(settings.behavior.prefixKey) }) }}
        </p>
        <p>{{ t('help.inputHint') }}</p>
        <p>{{ t('help.hint') }}</p>
      </div>
    </div>
  </div>
</template>
