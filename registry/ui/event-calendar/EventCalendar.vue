<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { addDays, addMonths, formatDate, startOfMonth, today as currentDate, weekday } from '../calendar'
import type { CalendarEvent, EventCalendarView } from './types'

const props = withDefaults(
  defineProps<{
    events: readonly CalendarEvent[]
    /** Events listed per day before the rest are folded into "+2 more". */
    maxPerDay?: number
    /** Language for month and weekday names. Fixed by default so server and browser render the same text. */
    locale?: string
    /** First column of the grid: 0 for Sunday, 1 for Monday, and so on. */
    weekStartsOn?: number
    /** The views to switch between. With more than one, a Month / Week switch shows in the header. */
    views?: readonly EventCalendarView[]
    /** First hour shown in the week view, 0 to 23. Earlier events are pinned to the top. */
    dayStart?: number
    /** Hour the week view ends at, 1 to 24. Later events are cut off at the bottom. */
    dayEnd?: number
  }>(),
  {
    maxPerDay: 3,
    locale: 'en-US',
    weekStartsOn: 0,
    views: () => ['month'],
    dayStart: 8,
    dayEnd: 20,
  },
)

const emit = defineEmits<{
  /** An event was pressed. */
  select: [event: CalendarEvent]
  /** A day's number, or its "+2 more", was pressed — the moment to show that day in full. */
  'select-date': [date: string]
}>()

/** The month on screen, as 'YYYY-MM'. Starts on the current month. */
const month = defineModel<string>('month')
/** Which view is on screen. Starts on the first of `views`. */
const view = defineModel<EventCalendarView>('view')
/** Any day in the week the week view shows, as 'YYYY-MM-DD'. Starts on today, or the first of `month`. */
const date = defineModel<string>('date')

// Filled in after mount: the server does not know what day it is for the visitor.
const today = ref<string>()
onMounted(() => {
  today.value = currentDate()
})

const first = computed(() => (month.value && /^\d{4}-\d{2}$/.test(month.value) ? `${month.value}-01` : startOfMonth(today.value ?? currentDate())))
const title = computed(() => formatDate(first.value, props.locale, { month: 'long', year: 'numeric' }))

const weeks = computed(() => {
  const offset = (weekday(first.value) - props.weekStartsOn + 7) % 7
  const start = addDays(first.value, -offset)
  // Only as many weeks as the month needs: five for most months, six for a few.
  const rows = Math.ceil((offset + Number(addDays(addMonths(first.value, 1), -1).slice(8))) / 7)
  return Array.from({ length: rows }, (_week, row) =>
    Array.from({ length: 7 }, (_day, column) => {
      const date = addDays(start, row * 7 + column)
      // All-day events first, then timed ones in order of starting time.
      const events = props.events
        .filter((event) => event.start <= date && date <= (event.end ?? event.start))
        .sort((a, b) => (isTimed(a) ? (a.startTime ?? '').padStart(5, '0') : '').localeCompare(isTimed(b) ? (b.startTime ?? '').padStart(5, '0') : ''))
      return {
        date,
        day: Number(date.slice(8)),
        label: formatDate(date, props.locale, { dateStyle: 'full' }),
        outside: startOfMonth(date) !== first.value,
        shown: events.slice(0, props.maxPerDay),
        more: Math.max(0, events.length - props.maxPerDay),
      }
    }),
  )
})

const weekdays = computed(() =>
  (weeks.value[0] ?? []).map(({ date }) => ({
    short: formatDate(date, props.locale, { weekday: 'short' }),
    long: formatDate(date, props.locale, { weekday: 'long' }),
  })),
)

const current = computed<EventCalendarView>(() => (view.value && props.views.includes(view.value) ? view.value : (props.views[0] ?? 'month')))

// Week view
const day = computed(() => {
  if (date.value && /^\d{4}-\d{2}-\d{2}$/.test(date.value)) return date.value
  const now = today.value ?? currentDate()
  return month.value && month.value !== now.slice(0, 7) ? first.value : now
})
const weekStart = computed(() => addDays(day.value, -((weekday(day.value) - props.weekStartsOn + 7) % 7)))
const range = computed(() => {
  const end = addDays(weekStart.value, 6)
  const format = new Intl.DateTimeFormat(props.locale, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
  return format.formatRange(new Date(`${weekStart.value}T00:00Z`), new Date(`${end}T00:00Z`))
})

const toMinutes = (time: string | undefined) => {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time ?? '')
  return match ? Number(match[1]) * 60 + Number(match[2]) : undefined
}
const timeLabel = (minutes: number) =>
  new Intl.DateTimeFormat(props.locale, {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(1970, 0, 1, 0, minutes)))
const isTimed = (event: CalendarEvent) => toMinutes(event.startTime) !== undefined && (event.end ?? event.start) === event.start

const hours = computed(() => {
  const from = Math.max(0, Math.min(23, Math.floor(props.dayStart)))
  const to = Math.max(from + 1, Math.min(24, Math.ceil(props.dayEnd)))
  return Array.from({ length: to - from }, (_, index) => from + index)
})

interface Placed {
  event: CalendarEvent
  label: string
  /** Position and size within the day, as fractions of the hours shown. */
  top: number
  height: number
  lane: number
  lanes: number
}

const days = computed(() => {
  const from = hours.value[0]! * 60
  const span = hours.value.length * 60
  return Array.from({ length: 7 }, (_, column) => {
    const date = addDays(weekStart.value, column)
    const onDay = props.events.filter((event) => event.start <= date && date <= (event.end ?? event.start))
    // Overlapping events sit side by side: each takes the first free lane, and a run of
    // overlapping events shares the width equally.
    const timed = onDay
      .filter(isTimed)
      .map((event) => {
        const start = toMinutes(event.startTime)!
        const end = Math.max(start + 15, toMinutes(event.endTime) ?? start + 60)
        return { event, start, end }
      })
      .sort((a, b) => a.start - b.start || b.end - a.end)
    const placed: Placed[] = []
    let group: Placed[] = []
    let laneEnds: number[] = []
    let groupEnd = -1
    const closeGroup = () => {
      group.forEach((item) => (item.lanes = laneEnds.length))
      group = []
      laneEnds = []
    }
    for (const { event, start, end } of timed) {
      if (start >= groupEnd) closeGroup()
      let lane = laneEnds.findIndex((laneEnd) => laneEnd <= start)
      if (lane === -1) lane = laneEnds.push(end) - 1
      else laneEnds[lane] = end
      groupEnd = Math.max(groupEnd, end)
      const top = Math.min(Math.max(start - from, 0), span - 15)
      const bottom = Math.min(Math.max(end - from, top + 15), span)
      const item = {
        event,
        label: `${timeLabel(start)} to ${timeLabel(end)}`,
        top: top / span,
        height: (bottom - top) / span,
        lane,
        lanes: 1,
      }
      group.push(item)
      placed.push(item)
    }
    closeGroup()
    return {
      date,
      label: formatDate(date, props.locale, { dateStyle: 'full' }),
      weekday: formatDate(date, props.locale, { weekday: 'short' }),
      day: Number(date.slice(8)),
      allDay: onDay.filter((event) => !isTimed(event)),
      timed: placed,
    }
  })
})
const hasAllDay = computed(() => days.value.some((column) => column.allDay.length))
const hourLabel = (hour: number) =>
  new Intl.DateTimeFormat(props.locale, {
    hour: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(1970, 0, 1, hour)))

function go(steps: number) {
  if (current.value === 'week') date.value = addDays(weekStart.value, steps * 7)
  else month.value = addMonths(first.value, steps).slice(0, 7)
}

function goToday() {
  const now = currentDate()
  month.value = now.slice(0, 7)
  date.value = now
}

function switchTo(next: EventCalendarView) {
  if (next === current.value) return
  // Keep to the same stretch of time: the week shows a day from the month on screen, and back.
  if (next === 'month') month.value = (date.value ? weekStart.value : day.value).slice(0, 7)
  else date.value = day.value
  view.value = next
}

const color = (event: CalendarEvent) => `var(--er-chart-${Math.max(1, Math.min(event.color ?? 1, 8))})`
</script>

<template>
  <div class="er-event-calendar">
    <div class="er-event-calendar-header">
      <h3 class="er-event-calendar-title" aria-live="polite">
        {{ current === 'week' ? range : title }}
      </h3>
      <div v-if="views.length > 1" class="er-event-calendar-views" role="group" aria-label="View">
        <button v-for="option in views" :key="option" type="button" class="er-event-calendar-button" :aria-pressed="current === option" @click="switchTo(option)">
          {{ option === 'week' ? 'Week' : 'Month' }}
        </button>
      </div>
      <button type="button" class="er-event-calendar-button" @click="goToday">Today</button>
      <button type="button" class="er-event-calendar-button" data-icon :aria-label="current === 'week' ? 'Previous week' : 'Previous month'" @click="go(-1)">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
      </button>
      <button type="button" class="er-event-calendar-button" data-icon :aria-label="current === 'week' ? 'Next week' : 'Next month'" @click="go(1)">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
      </button>
    </div>

    <!-- Week: one column per day, each a named group listing its events with their times, laid out by the hour. -->
    <div v-if="current === 'week'" class="er-event-calendar-scroll">
      <div class="er-event-calendar-week" :style="{ '--er-event-calendar-hours': hours.length }">
        <div class="er-event-calendar-corner" />
        <div v-for="column in days" :key="column.date" class="er-event-calendar-weekday" :data-today="column.date === today ? '' : undefined">
          <button type="button" class="er-event-calendar-day" :aria-label="column.label" :aria-current="column.date === today ? 'date' : undefined" @click="emit('select-date', column.date)">
            <span aria-hidden="true">{{ column.weekday }}</span>
            <strong aria-hidden="true">{{ column.day }}</strong>
          </button>
        </div>

        <template v-if="hasAllDay">
          <div class="er-event-calendar-gutter" aria-hidden="true">All day</div>
          <ul v-for="column in days" :key="column.date" class="er-event-calendar-all-day" :aria-label="`All day, ${column.label}`">
            <li v-for="event in column.allDay" :key="event.id">
              <button type="button" class="er-event-calendar-event" :title="event.title" @click="emit('select', event)">
                <span class="er-event-calendar-dot" :style="{ background: color(event) }" />
                <span>{{ event.title }}</span>
              </button>
            </li>
          </ul>
        </template>

        <div class="er-event-calendar-hours" aria-hidden="true">
          <span v-for="hour in hours" :key="hour">{{ hourLabel(hour) }}</span>
        </div>
        <ul v-for="column in days" :key="column.date" class="er-event-calendar-column" :aria-label="column.label" :data-today="column.date === today ? '' : undefined">
          <li
            v-for="item in column.timed"
            :key="item.event.id"
            :style="{
              top: `${item.top * 100}%`,
              height: `${item.height * 100}%`,
              left: `${(item.lane / item.lanes) * 100}%`,
              width: `${100 / item.lanes}%`,
              '--er-event-color': color(item.event),
            }"
          >
            <button type="button" class="er-event-calendar-block" :aria-label="`${item.event.title}, ${item.label}`" @click="emit('select', item.event)">
              <strong>{{ item.event.title }}</strong>
              <span>{{ item.label }}</span>
            </button>
          </li>
        </ul>
      </div>
    </div>

    <!-- A real table: screen readers announce the weekday with each day, and can move by row and column. -->
    <div v-else class="er-event-calendar-scroll">
      <table>
        <thead>
          <tr>
            <th v-for="(name, index) in weekdays" :key="index" scope="col" :abbr="name.long">{{ name.short }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(week, row) in weeks" :key="row">
            <td v-for="cell in week" :key="cell.date" :data-outside="cell.outside ? '' : undefined" :data-today="cell.date === today ? '' : undefined">
              <button type="button" class="er-event-calendar-day" :aria-label="cell.label" :aria-current="cell.date === today ? 'date' : undefined" @click="emit('select-date', cell.date)">
                {{ cell.day }}
              </button>
              <ul v-if="cell.shown.length">
                <li v-for="event in cell.shown" :key="event.id">
                  <!-- The colour is a marker beside the title; the title itself stays in the text colour. -->
                  <button type="button" class="er-event-calendar-event" :title="event.title" @click="emit('select', event)">
                    <span class="er-event-calendar-dot" :style="{ background: color(event) }" />
                    <span>{{ event.title }}</span>
                  </button>
                </li>
              </ul>
              <button v-if="cell.more" type="button" class="er-event-calendar-more" :aria-label="`${cell.more} more on ${cell.label}`" @click="emit('select-date', cell.date)">
                +{{ cell.more }} more
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style>
@layer components {
  .er-event-calendar {
    display: grid;
    gap: 0.75rem;
    width: 100%;
    min-width: 0;
    font-size: 0.8125rem;
  }

  .er-event-calendar-header {
    display: flex;
    align-items: center;
    gap: 0.375rem;
  }

  .er-event-calendar-title {
    flex: 1;
    margin: 0;
    font-size: 1rem;
    font-weight: var(--er-weight-semibold);
  }

  .er-event-calendar-button {
    display: inline-grid;
    place-items: center;
    height: 1.875rem;
    padding: 0 0.625rem;
    border: 1px solid var(--er-input);
    border-radius: var(--er-radius-md);
    background: var(--er-input-background);
    color: var(--er-foreground);
    font: inherit;
    font-weight: var(--er-weight-medium);
    cursor: pointer;
    transition: background-color var(--er-duration);
  }

  .er-event-calendar-button[data-icon] {
    width: 1.875rem;
    padding: 0;
  }

  .er-event-calendar-button:hover {
    background: var(--er-accent);
  }

  .er-event-calendar-button svg {
    width: 1rem;
    height: 1rem;
  }

  .er-event-calendar-scroll {
    border: 1px solid var(--er-border);
    border-radius: var(--er-radius-lg);
    overflow-x: auto;
  }

  .er-event-calendar table {
    width: 100%;
    min-width: 36rem;
    border-collapse: collapse;
    table-layout: fixed;
  }

  .er-event-calendar th {
    height: 2rem;
    border-bottom: 1px solid var(--er-border);
    color: var(--er-muted-foreground);
    font-size: 0.75rem;
    font-weight: var(--er-weight-medium);
  }

  .er-event-calendar td {
    height: 6.25rem;
    padding: 0.25rem;
    border-top: 1px solid var(--er-border);
    border-left: 1px solid var(--er-border);
    vertical-align: top;
  }

  .er-event-calendar tbody tr:first-child td {
    border-top: 0;
  }

  .er-event-calendar td:first-child {
    border-left: 0;
  }

  .er-event-calendar td[data-outside] {
    background: color-mix(in oklab, var(--er-muted) 45%, transparent);
  }

  .er-event-calendar td[data-outside] .er-event-calendar-day {
    color: var(--er-muted-foreground);
  }

  .er-event-calendar-day {
    display: grid;
    place-items: center;
    min-width: 1.5rem;
    height: 1.5rem;
    margin-bottom: 0.125rem;
    padding: 0 0.25rem;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: var(--er-foreground);
    font: inherit;
    font-variant-numeric: tabular-nums;
    cursor: pointer;
  }

  .er-event-calendar-day:hover {
    background: var(--er-accent);
  }

  .er-event-calendar td[data-today] .er-event-calendar-day {
    background: var(--er-primary);
    color: var(--er-primary-foreground);
    font-weight: var(--er-weight-semibold);
  }

  .er-event-calendar ul {
    display: grid;
    gap: 1px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .er-event-calendar-event,
  .er-event-calendar-more {
    display: flex;
    align-items: center;
    gap: 0.375rem;
    width: 100%;
    min-width: 0;
    height: 1.25rem;
    padding: 0 0.25rem;
    border: 0;
    border-radius: var(--er-radius-sm);
    background: transparent;
    color: var(--er-foreground);
    font: inherit;
    font-size: 0.75rem;
    text-align: left;
    cursor: pointer;
  }

  .er-event-calendar-event:hover,
  .er-event-calendar-more:hover {
    background: var(--er-accent);
  }

  .er-event-calendar-event span:last-child {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .er-event-calendar-dot {
    flex-shrink: 0;
    width: 0.5rem;
    height: 0.5rem;
    border-radius: 50%;
  }

  .er-event-calendar-more {
    color: var(--er-muted-foreground);
  }

  .er-event-calendar-views {
    display: inline-flex;
    margin-right: 0.375rem;
  }

  .er-event-calendar-views .er-event-calendar-button:not(:first-child) {
    margin-left: -1px;
    border-top-left-radius: 0;
    border-bottom-left-radius: 0;
  }

  .er-event-calendar-views .er-event-calendar-button:not(:last-child) {
    border-top-right-radius: 0;
    border-bottom-right-radius: 0;
  }

  .er-event-calendar-button[aria-pressed='true'] {
    position: relative;
    background: var(--er-accent);
    color: var(--er-accent-foreground);
  }

  /* Week view */
  .er-event-calendar-week {
    --er-event-calendar-hour: 3rem;
    display: grid;
    grid-template-columns: 3.5rem repeat(7, minmax(0, 1fr));
    min-width: 40rem;
  }

  .er-event-calendar-corner,
  .er-event-calendar-weekday {
    border-bottom: 1px solid var(--er-border);
  }

  .er-event-calendar-weekday {
    display: grid;
    place-items: center;
    padding: 0.375rem 0;
    border-left: 1px solid var(--er-border);
  }

  .er-event-calendar-weekday .er-event-calendar-day {
    display: grid;
    gap: 0.125rem;
    height: auto;
    padding: 0.25rem 0.5rem;
    border-radius: var(--er-radius-md);
    color: var(--er-muted-foreground);
    font-size: 0.75rem;
  }

  .er-event-calendar-weekday .er-event-calendar-day strong {
    color: var(--er-foreground);
    font-size: 1.125rem;
    font-weight: var(--er-weight-semibold);
  }

  .er-event-calendar-weekday[data-today] .er-event-calendar-day {
    background: var(--er-primary);
    color: var(--er-primary-foreground);
  }

  .er-event-calendar-weekday[data-today] .er-event-calendar-day strong {
    color: inherit;
  }

  .er-event-calendar-gutter {
    padding: 0.375rem 0.5rem 0 0;
    border-bottom: 1px solid var(--er-border);
    color: var(--er-muted-foreground);
    font-size: 0.6875rem;
    text-align: right;
  }

  .er-event-calendar .er-event-calendar-all-day {
    align-content: start;
    min-height: 1.75rem;
    padding: 0.25rem;
    border-bottom: 1px solid var(--er-border);
    border-left: 1px solid var(--er-border);
  }

  .er-event-calendar-hours {
    display: grid;
    grid-template-rows: repeat(var(--er-event-calendar-hours), var(--er-event-calendar-hour));
    color: var(--er-muted-foreground);
    font-size: 0.6875rem;
    font-variant-numeric: tabular-nums;
    text-align: right;
  }

  .er-event-calendar-hours span {
    padding-right: 0.5rem;
    transform: translateY(-0.5em);
  }

  .er-event-calendar-hours span:first-child {
    transform: none;
  }

  .er-event-calendar .er-event-calendar-column {
    position: relative;
    display: block;
    height: calc(var(--er-event-calendar-hours) * var(--er-event-calendar-hour));
    border-left: 1px solid var(--er-border);
    /* A line on every hour. */
    background: repeating-linear-gradient(to bottom, transparent 0 calc(var(--er-event-calendar-hour) - 1px), var(--er-border) calc(var(--er-event-calendar-hour) - 1px) var(--er-event-calendar-hour));
  }

  .er-event-calendar-column[data-today] {
    background-color: color-mix(in oklab, var(--er-primary) 4%, transparent);
  }

  .er-event-calendar-column > li {
    position: absolute;
    padding: 1px 2px;
  }

  .er-event-calendar-block {
    display: flex;
    flex-direction: column;
    gap: 0.0625rem;
    width: 100%;
    height: 100%;
    min-height: 1.25rem;
    padding: 0.125rem 0.375rem;
    overflow: hidden;
    border: 0;
    border-left: 3px solid var(--er-event-color);
    border-radius: var(--er-radius-sm);
    background: color-mix(in oklab, var(--er-event-color) 16%, var(--er-background));
    color: var(--er-foreground);
    font: inherit;
    font-size: 0.75rem;
    line-height: 1.2;
    text-align: left;
    cursor: pointer;
  }

  .er-event-calendar-block:hover {
    background: color-mix(in oklab, var(--er-event-color) 26%, var(--er-background));
  }

  .er-event-calendar-block strong,
  .er-event-calendar-block span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .er-event-calendar-block strong {
    font-weight: var(--er-weight-semibold);
  }

  .er-event-calendar-block span {
    color: var(--er-muted-foreground);
  }

  .er-event-calendar-block:focus-visible {
    outline: 2px solid var(--er-ring);
    outline-offset: 1px;
  }

  .er-event-calendar-button:focus-visible,
  .er-event-calendar-day:focus-visible,
  .er-event-calendar-event:focus-visible,
  .er-event-calendar-more:focus-visible {
    outline: 2px solid var(--er-ring);
    outline-offset: 1px;
  }
}
</style>
