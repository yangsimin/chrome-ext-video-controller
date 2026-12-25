<script setup lang="ts">
withDefaults(defineProps<{
  size?: number
}>(), {
  size: 32,
})
</script>

<template>
  <span
    class="vc-brandmark"
    :style="{ width: `${size}px`, height: `${size}px` }"
    aria-hidden="true"
  >
    <svg viewBox="0 0 40 40" focusable="false">
      <rect width="40" height="40" rx="10" fill="#2563EB" />
      <path d="M16 11.5 29 20 16 28.5Z" fill="#FFFFFF" />
    </svg>
  </span>
</template>
