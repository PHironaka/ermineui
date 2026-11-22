<script setup lang="ts">
import { computed, ref } from 'vue'
import { Button } from '../../ui/button'
import { Calendar, formatDate, today } from '../../ui/calendar'
import { Checkbox } from '../../ui/checkbox'
import { EventCalendar, type CalendarEvent, type EventCalendarView } from '../../ui/event-calendar'
import { Label } from '../../ui/label'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '../../ui/sheet'
import { sampleCalendarEvents, sampleCalendars, type CalendarAppEvent, type CalendarSource } from './sample-data'

const props = withDefaults(
  defineProps<{
    calendars?: CalendarSource[]
    events?: CalendarAppEvent[]
    /** Accessible name of the whole app. */
    label?: string
    locale?: string
    /** First column of the grids: 0 for Sunday, 1 for Monday, and so on. */
    weekStartsOn?: number
    /** Hours the week view shows. */
    dayStart?: number
    dayEnd?: number
  }>(),
  {
    calendars: () => sampleCalendars,
    events: () => sampleCalendarEvents(today()),
    label: 'Calendar',
    locale: 'en-US',
    weekStartsOn: 1,
    dayStart: 8,
    dayEnd: 20,
  },
)

const emit = defineEmits<{
  /** "New event" was pressed, with the day in view, so a form can start on it. */
  create: [date: string]
  edit: [event: CalendarAppEvent]
  delete: [event: CalendarAppEvent]
}>()

const view = defineModel<EventCalendarView>('view', { default: 'week' })
/** The day the week shows, and the small month picks, as 'YYYY-MM-DD'. */
const date = defineModel<string>('date', { default: () => today() })
/** ids of the calendars shown. Starts with all of them. */
const shown = defineModel<string[] | undefined>('shown')

const visibleIds = computed(() => shown.value ?? props.calendars.map((calendar) => calendar.id))
const month = ref(date.value.slice(0, 7))

const colorOf = (calendarId: string) => props.calendars.find((calendar) => calendar.id === calendarId)?.color ?? 1
const visibleEvents = computed<CalendarEvent[]>(() =>
  props.events.filter((event) => visibleIds.value.includes(event.calendar)).map((event) => ({ ...event, color: colorOf(event.calendar) })),
)

function toggle(calendarId: string, on: boolean) {
  const next = on ? [...visibleIds.value, calendarId] : visibleIds.value.filter((other) => other !== calendarId)
  shown.value = props.calendars.map((calendar) => calendar.id).filter((other) => next.includes(other))
}

/** A day picked in the small month: the big view moves there. */
function jump(day: string) {
  date.value = day
  month.value = day.slice(0, 7)
}

/** A day pressed in the big view: show that week. */
function openDay(day: string) {
  jump(day)
  view.value = 'week'
}

// Details
const open = ref(false)
const selected = ref<CalendarAppEvent>()
function openEvent(event: CalendarEvent) {
  selected.value = props.events.find((other) => other.id === event.id)
  open.value = selected.value !== undefined
}

const when = computed(() => {
  const event = selected.value
  if (!event) return ''
  const full = (value: string) => formatDate(value, props.locale, { dateStyle: 'full' })
  const time = (value: string) => {
    const [hours, minutes] = value.split(':').map(Number)
    return new Intl.DateTimeFormat(props.locale, { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }).format(new Date(Date.UTC(1970, 0, 1, hours, minutes)))
  }
  if (event.end && event.end !== event.start) return `${full(event.start)} to ${full(event.end)}`
  if (event.startTime) return `${full(event.start)}, ${time(event.startTime)}${event.endTime ? ` to ${time(event.endTime)}` : ''}`
  return `${full(event.start)}, all day`
})
const calendarName = computed(() => props.calendars.find((calendar) => calendar.id === selected.value?.calendar)?.name)

function act(kind: 'edit' | 'delete') {
  const event = selected.value
  open.value = false
  if (!event) return
  if (kind === 'edit') emit('edit', event)
  else emit('delete', event)
}
</script>

<template>
  <section class="er-calendar-app" :aria-label="label">
    <aside class="er-calendar-app-side" aria-label="Calendars and dates">
      <Button class="er-calendar-app-new" @click="emit('create', date)">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        New event
      </Button>
      <Calendar :model-value="date" :locale="locale" :week-starts-on="weekStartsOn" class="er-calendar-app-mini" @update:model-value="(day) => day && jump(day)" />
      <fieldset class="er-calendar-app-sources">
        <legend>My calendars</legend>
        <Label v-for="calendar in calendars" :key="calendar.id" class="er-calendar-app-source">
          <Checkbox :model-value="visibleIds.includes(calendar.id)" @update:model-value="(on) => toggle(calendar.id, !!on)" />
          <span class="er-calendar-app-swatch" :style="{ background: `var(--er-chart-${calendar.color})` }" aria-hidden="true" />
          {{ calendar.name }}
        </Label>
      </fieldset>
    </aside>

    <div class="er-calendar-app-main">
      <EventCalendar
        v-model:view="view"
        v-model:date="date"
        v-model:month="month"
        :events="visibleEvents"
        :views="['month', 'week']"
        :locale="locale"
        :week-starts-on="weekStartsOn"
        :day-start="dayStart"
        :day-end="dayEnd"
        @select="openEvent"
        @select-date="openDay"
      />
    </div>

    <Sheet v-model:open="open">
      <SheetContent side="right" class="er-calendar-app-details">
        <SheetHeader>
          <SheetTitle>{{ selected?.title }}</SheetTitle>
          <SheetDescription>{{ when }}</SheetDescription>
        </SheetHeader>
        <dl v-if="selected" class="er-calendar-app-facts">
          <div v-if="calendarName">
            <dt>Calendar</dt>
            <dd><span class="er-calendar-app-swatch" :style="{ background: `var(--er-chart-${colorOf(selected.calendar)})` }" aria-hidden="true" /> {{ calendarName }}</dd>
          </div>
          <div v-if="selected.location">
            <dt>Where</dt>
            <dd>{{ selected.location }}</dd>
          </div>
          <div v-if="selected.notes">
            <dt>Notes</dt>
            <dd>{{ selected.notes }}</dd>
          </div>
        </dl>
        <SheetFooter class="er-calendar-app-actions">
          <Button variant="outline" @click="act('edit')">Edit</Button>
          <Button variant="ghost" @click="act('delete')">Delete</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  </section>
</template>

<style>
@layer components {
  .er-calendar-app {
    container-type: inline-size;
    display: grid;
    gap: var(--er-space-6);
  }

  @container (min-width: 52rem) {
    .er-calendar-app {
      grid-template-columns: 16rem minmax(0, 1fr);
      align-items: start;
    }
  }

  .er-calendar-app-side {
    display: grid;
    gap: var(--er-space-5);
    align-content: start;
  }

  .er-calendar-app-new {
    justify-self: start;
  }

  .er-calendar-app-new svg {
    width: 1rem;
    height: 1rem;
  }

  .er-calendar-app-main {
    min-width: 0;
  }

  .er-calendar-app-sources {
    display: grid;
    gap: var(--er-space-2);
    margin: 0;
    padding: 0;
    border: 0;
  }

  .er-calendar-app-sources legend {
    margin-bottom: var(--er-space-2);
    padding: 0;
    color: var(--er-muted-foreground);
    font-size: 0.75rem;
    font-weight: var(--er-weight-semibold);
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .er-calendar-app-source {
    display: flex;
    align-items: center;
    gap: var(--er-space-2);
  }

  .er-calendar-app-swatch {
    display: inline-block;
    flex-shrink: 0;
    width: 0.625rem;
    height: 0.625rem;
    border-radius: 50%;
  }

  .er-calendar-app-facts {
    display: grid;
    gap: var(--er-space-4);
    margin: 0;
  }

  .er-calendar-app-facts dt {
    color: var(--er-muted-foreground);
    font-size: 0.75rem;
    font-weight: var(--er-weight-semibold);
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .er-calendar-app-facts dd {
    display: flex;
    align-items: center;
    gap: var(--er-space-2);
    margin: var(--er-space-1) 0 0;
  }

  .er-calendar-app-actions {
    display: flex;
    gap: var(--er-space-2);
  }
}
</style>
