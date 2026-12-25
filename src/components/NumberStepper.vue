<script setup lang="ts">
import { ref, watch } from 'vue'
import AppIcon from './AppIcon.vue'

const props = withDefaults(defineProps<{
  modelValue: number
  min: number
  max: number
  step?: number
  precision?: number
  unit?: string
  ariaLabel?: string
}>(), {
  step: 1,
  precision: 0,
  unit: '',
})

const emit = defineEmits<{
  (event: 'update:modelValue', value: number): void
}>()

const text = ref(format(props.modelValue))

function format(value: number) {
  if (props.precision <= 0)
    return String(Math.round(value))
  return String(Number(value.toFixed(props.precision)))
}

function normalize(value: number) {
  const clamped = Math.min(Math.max(value, props.min), props.max)
  if (props.precision <= 0)
    return Math.round(clamped)
  const factor = 10 ** props.precision
  return Math.round(clamped * factor) / factor
}

function commit() {
  const parsed = Number(text.value)
  if (!Number.isFinite(parsed)) {
    text.value = format(props.modelValue)
    return
  }
  const next = normalize(parsed)
  text.value = format(next)
  if (next !== props.modelValue)
    emit('update:modelValue', next)
}

function stepBy(direction: number) {
  const next = normalize(props.modelValue + direction * props.step)
  text.value = format(next)
  emit('update:modelValue', next)
}

watch(() => props.modelValue, (value) => {
  text.value = format(value)
})
</script>

<template>
  <div class="vc-stepper">
    <button
      type="button"
      class="vc-stepper__btn"
      :aria-label="`${ariaLabel ?? ''} -`"
      :disabled="modelValue <= min"
      @click="stepBy(-1)"
    >
      <AppIcon name="minus" :size="13" />
    </button>
    <input
      v-model="text"
      class="vc-stepper__input"
      type="text"
      inputmode="decimal"
      :aria-label="ariaLabel"
      @change="commit"
      @keydown.enter="($event.target as HTMLInputElement).blur()"
      @keydown.up.prevent="stepBy(1)"
      @keydown.down.prevent="stepBy(-1)"
    >
    <span v-if="unit" class="vc-stepper__unit">{{ unit }}</span>
    <button
      type="button"
      class="vc-stepper__btn"
      :aria-label="`${ariaLabel ?? ''} +`"
      :disabled="modelValue >= max"
      @click="stepBy(1)"
    >
      <AppIcon name="plus" :size="13" />
    </button>
  </div>
</template>
