<script setup lang="ts">
import { computed } from 'vue'
import { locale, t } from '~/shared/i18n'
import { formatKeyToken } from '~/shared/shortcuts'

const props = defineProps<{
  token: string
}>()

const label = computed(() => props.token ? formatKeyToken(props.token, locale.value) : t('shortcuts.empty'))
</script>

<template>
  <kbd class="vc-kbd" :class="{ 'vc-kbd--empty': !token }">{{ label }}</kbd>
</template>
