<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { relativeTime } from './relative'

const props = withDefaults(
  defineProps<{
    /** The moment: a Date, a timestamp, or text that Date understands (ISO 8601 is safest). */
    datetime: Date | number | string
    /** BCP 47 locale for the words and the full date. Fixed by default, so server and browser agree. */
    locale?: string
    /** "long": "3 minutes ago"; "short": "3 min. ago"; "narrow": "3m ago". */
    format?: 'long' | 'short' | 'narrow'
    /** "auto" allows "yesterday" and "now"; "always" keeps numbers: "1 day ago". */
    numeric?: 'auto' | 'always'
    /** Past this many days away, show the date itself instead ("12 Mar 2025"). */
    absoluteAfter?: number
    /** How the date is written, for the hover title and past `absoluteAfter`. */
    dateStyle?: Intl.DateTimeFormatOptions
  }>(),
  { locale: 'en-US', format: 'long', numeric: 'auto', dateStyle: () => ({ dateStyle: 'medium', timeStyle: 'short' }) },
)

const time = computed(() => (typeof props.datetime === 'object' ? props.datetime : new Date(props.datetime)))
const valid = computed(() => !Number.isNaN(time.value.getTime()))
const full = computed(() => (valid.value ? new Intl.DateTimeFormat(props.locale, props.dateStyle).format(time.value) : ''))

// The clock is read only after mount: a server and a browser never agree on what time it is, and
// text that differs between them breaks hydration. Until then the full date is shown.
const now = ref<number>()
let timer: ReturnType<typeof setTimeout> | undefined

const text = computed(() => {
  if (!valid.value || now.value === undefined) return full.value
  if (props.absoluteAfter !== undefined && Math.abs(time.value.getTime() - now.value) > props.absoluteAfter * 86_400_000) return full.value
  return relativeTime(time.value, now.value, { locale: props.locale, style: props.format, numeric: props.numeric }).text
})

function tick() {
  clearTimeout(timer)
  now.value = Date.now()
  const { refreshIn } = relativeTime(time.value, now.value, { locale: props.locale })
  // Timers longer than about 24 days overflow; nothing needs waking that rarely anyway.
  if (Number.isFinite(refreshIn)) timer = setTimeout(tick, Math.min(refreshIn, 86_400_000))
}

onMounted(() => {
  tick()
  // A tab in the background may have slept through its timers.
  document.addEventListener('visibilitychange', onVisible)
})
function onVisible() {
  if (document.visibilityState === 'visible') tick()
}
watch(time, tick)
onBeforeUnmount(() => {
  clearTimeout(timer)
  document.removeEventListener('visibilitychange', onVisible)
})
</script>

<template>
  <time class="er-relative-time" :datetime="valid ? time.toISOString() : undefined" :title="full">{{ text }}</time>
</template>
