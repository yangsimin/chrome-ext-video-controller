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
      <rect x="1.4" y="1.4" width="37.2" height="37.2" rx="10.5" fill="#F2E05A" stroke="#171A1E" stroke-width="2.8" />
      <path d="M16 12.4 28.4 20 16 27.6Z" fill="#171A1E" />
      <circle cx="32" cy="8.5" r="3.6" fill="#E23B2E" stroke="#171A1E" stroke-width="2" />
    </svg>
  </span>
</template>
