<script setup lang="ts">
import { computed, useId, watch } from 'vue'
import { formatDate } from '../calendar'
import type { SlotDay } from './types'

const props = withDefaults(
  defineProps<{
    days: SlotDay[]
    /** Submit the chosen slot with a form under this name, as 'YYYY-MM-DDTHH:MM'. */
    name?: string
    /** Accessible name of the whole picker. */
    label?: string
    /** Shown under the times, so it is clear which clock they follow, such as "Times are in London time (GMT)". */
    timeZoneNote?: string
    /** Length of each slot in minutes, to show when it ends. 0 shows the start only. */
    duration?: number
    locale?: string
    disabled?: boolean
  }>(),
  { label: 'Choose a time', duration: 30, locale: 'en-US' },
)

/** The chosen slot, as 'YYYY-MM-DDTHH:MM'. */
const value = defineModel<string>()
/** The day whose times are showing, as 'YYYY-MM-DD'. Starts on the chosen slot's day, or the first day with times. */
const day = defineModel<string>('day')

const id = useId()
const shownDay = computed(
  () => (day.value && props.days.some((entry) => entry.date === day.value) ? day.value : undefined) ?? value.value?.slice(0, 10) ?? props.days.find((entry) => entry.times.length)?.date,
)
const times = computed(() => props.days.find((entry) => entry.date === shownDay.value)?.times ?? [])

// A chosen slot that is no longer free (the days were reloaded) is let go.
watch(
  () => props.days,
  (days) => {
    if (!value.value) return
    const [date, time] = value.value.split('T')
    if (!days.some((entry) => entry.date === date && entry.times.includes(time!))) value.value = undefined
  },
  { deep: true },
)

const clock = (time: string) => {
  const [hours, minutes] = time.split(':').map(Number)
  return new Date(Date.UTC(1970, 0, 1, hours, minutes))
}
const timeLabel = (time: string) => new Intl.DateTimeFormat(props.locale, { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }).format(clock(time))
const rangeLabel = (time: string) => {
  if (!props.duration) return timeLabel(time)
  const end = new Date(clock(time).getTime() + props.duration * 60_000)
  return `${timeLabel(time)} to ${new Intl.DateTimeFormat(props.locale, { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }).format(end)}`
}
const weekday = (date: string) => formatDate(date, props.locale, { weekday: 'short' })
const dayNumber = (date: string) => formatDate(date, props.locale, { day: 'numeric' })
const month = (date: string) => formatDate(date, props.locale, { month: 'short' })
const longDay = (date: string) => formatDate(date, props.locale, { weekday: 'long', month: 'long', day: 'numeric' })
const free = (entry: SlotDay) => (entry.times.length === 0 ? 'full' : entry.times.length === 1 ? '1 time' : `${entry.times.length} times`)
</script>

<template>
  <div class="er-slot-picker" role="group" :aria-label="label" :data-disabled="disabled || undefined">
    <fieldset class="er-slot-picker-days" :disabled="disabled">
      <legend class="er-slot-picker-legend">Day</legend>
      <div class="er-slot-picker-strip">
        <label v-for="entry in days" :key="entry.date" class="er-slot-picker-day" :data-full="entry.times.length ? undefined : ''">
          <input
            type="radio"
            class="er-slot-picker-input"
            :name="`${id}-day`"
            :value="entry.date"
            :checked="entry.date === shownDay"
            :disabled="!entry.times.length"
            :aria-label="`${longDay(entry.date)}, ${free(entry)}`"
            @change="day = entry.date"
          />
          <span aria-hidden="true" class="er-slot-picker-weekday">{{ weekday(entry.date) }}</span>
          <span aria-hidden="true" class="er-slot-picker-date">{{ dayNumber(entry.date) }}</span>
          <span aria-hidden="true" class="er-slot-picker-month">{{ month(entry.date) }}</span>
        </label>
      </div>
    </fieldset>

    <fieldset class="er-slot-picker-times" :disabled="disabled">
      <legend class="er-slot-picker-legend">{{ shownDay ? `Times on ${longDay(shownDay)}` : 'Times' }}</legend>
      <div v-if="times.length" class="er-slot-picker-grid">
        <label v-for="time in times" :key="time" class="er-slot-picker-time">
          <input
            type="radio"
            class="er-slot-picker-input"
            :name="name ?? `${id}-time`"
            :value="`${shownDay}T${time}`"
            :checked="value === `${shownDay}T${time}`"
            :aria-label="rangeLabel(time)"
            @change="value = `${shownDay}T${time}`"
          />
          <span aria-hidden="true">{{ timeLabel(time) }}</span>
        </label>
      </div>
      <p v-else class="er-slot-picker-empty">No free times on this day.</p>
      <p v-if="timeZoneNote" class="er-slot-picker-note">{{ timeZoneNote }}</p>
    </fieldset>
  </div>
</template>

<style>
@layer components {
  .er-slot-picker {
    display: grid;
    gap: 1.25rem;
    min-width: 0;
  }

  .er-slot-picker fieldset {
    min-width: 0;
    margin: 0;
    padding: 0;
    border: 0;
  }

  .er-slot-picker-legend {
    margin-bottom: 0.5rem;
    padding: 0;
    font-size: 0.875rem;
    font-weight: var(--er-weight-semibold);
  }

  /* The real radio covers its label, invisible, so pressing anywhere picks it and focus shows on the label. */
  .er-slot-picker-input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    opacity: 0;
    cursor: inherit;
  }

  .er-slot-picker-strip {
    display: flex;
    gap: 0.5rem;
    padding: 2px;
    overflow-x: auto;
    scroll-snap-type: x proximity;
  }

  .er-slot-picker-day,
  .er-slot-picker-time {
    position: relative;
    border: 1px solid var(--er-input);
    border-radius: var(--er-radius-md);
    background: var(--er-input-background);
    color: var(--er-foreground);
    cursor: pointer;
    transition:
      background-color var(--er-duration),
      border-color var(--er-duration);
  }

  .er-slot-picker-day {
    display: grid;
    flex: 0 0 4rem;
    justify-items: center;
    gap: 0.125rem;
    padding: 0.5rem 0.25rem;
    scroll-snap-align: start;
  }

  .er-slot-picker-weekday,
  .er-slot-picker-month {
    color: var(--er-muted-foreground);
    font-size: 0.75rem;
  }

  .er-slot-picker-date {
    font-size: 1.25rem;
    font-weight: var(--er-weight-semibold);
    font-variant-numeric: tabular-nums;
    line-height: 1.2;
  }

  .er-slot-picker-day[data-full] {
    border-style: dashed;
    cursor: not-allowed;
    opacity: 0.5;
  }

  .er-slot-picker-day[data-full] .er-slot-picker-date {
    text-decoration: line-through;
  }

  .er-slot-picker-day:hover:not([data-full]),
  .er-slot-picker-time:hover {
    background: var(--er-accent);
  }

  .er-slot-picker-day:has(:checked),
  .er-slot-picker-time:has(:checked) {
    border-color: var(--er-primary);
    background: var(--er-primary);
    color: var(--er-primary-foreground);
  }

  .er-slot-picker-day:has(:checked) .er-slot-picker-weekday,
  .er-slot-picker-day:has(:checked) .er-slot-picker-month {
    color: inherit;
  }

  .er-slot-picker-day:has(:focus-visible),
  .er-slot-picker-time:has(:focus-visible) {
    outline: 2px solid var(--er-ring);
    outline-offset: 2px;
  }

  .er-slot-picker-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(5.5rem, 1fr));
    gap: 0.5rem;
  }

  .er-slot-picker-time {
    display: grid;
    place-items: center;
    height: var(--er-control-md);
    font-size: 0.875rem;
    font-weight: var(--er-weight-medium);
    font-variant-numeric: tabular-nums;
  }

  .er-slot-picker-empty,
  .er-slot-picker-note {
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 0.8125rem;
  }

  .er-slot-picker-note {
    margin-top: 0.75rem;
  }

  .er-slot-picker[data-disabled] {
    opacity: 0.5;
  }
}
</style>
