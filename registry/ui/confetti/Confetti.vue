<script setup lang="ts">
import { ref, watch } from 'vue'
import { confetti, type ConfettiOptions } from './confetti'

const props = withDefaults(
  defineProps<{
    /** Bursts each time this changes to something truthy: a counter you add to, or a flag such as `saved`. */
    fire?: unknown
    /** Burst from the middle of what is in the slot (or this element when empty), or from the bottom of the window. */
    from?: 'self' | 'window'
    /** How many pieces. */
    count?: number
    /** How wide the burst fans out, in degrees. */
    spread?: number
    /** Colours of the pieces. Defaults to the theme's chart colours. */
    colors?: string[]
  }>(),
  { from: 'self', count: 80, spread: 70 },
)

const emit = defineEmits<{
  /** The last piece has gone (or straight away, with reduced motion). */
  done: []
}>()

const root = ref<HTMLElement | null>(null)

function fire(options: ConfettiOptions = {}) {
  return confetti({
    origin: props.from === 'self' && root.value ? (root.value.firstElementChild ?? root.value) : undefined,
    count: props.count,
    spread: props.spread,
    colors: props.colors,
    ...options,
  }).then(() => emit('done'))
}

watch(
  () => props.fire,
  (value) => {
    if (value) fire()
  },
)

defineExpose({ fire })
</script>

<template>
  <span ref="root" class="er-confetti"><slot /></span>
</template>

<style>
@layer components {
  .er-confetti {
    display: contents;
  }
}
</style>
