<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { activityLayout, localToday, shiftDate, type ActivityDay } from './layout'

const props = withDefaults(
  defineProps<{
    /** A count for each day, keyed "YYYY-MM-DD". Days left out count as none. */
    values: Record<string, number>
    /** Accessible name, e.g. "Contributions in the last year". */
    label: string
    /** The last day shown, "YYYY-MM-DD". Default: today. Pass it when rendering on a server. */
    end?: string
    /** How many weeks to show. */
    weeks?: number
    /** The first day of each column: 0 for Sunday, 1 for Monday. */
    weekStart?: 0 | 1
    /** BCP 47 locale for month and day names. */
    locale?: string
    /** How a count is written: "3 contributions". */
    format?: (count: number) => string
  }>(),
  { weeks: 53, weekStart: 0, locale: 'en-US' },
)

const emit = defineEmits<{
  /** A day was pressed, or chosen with Enter or Space. */
  select: [day: ActivityDay]
}>()

defineSlots<{
  /** The line above the grid. Default: the total, e.g. "214 contributions". */
  summary?: (props: { total: number; max: number }) => unknown
}>()

const writeCount = (count: number) => (props.format ?? ((n: number) => `${n} ${n === 1 ? 'contribution' : 'contributions'}`))(count)

const layout = computed(() => activityLayout(props.values, props.end ?? localToday(), props.weeks, props.weekStart))
/** Days by row, then by week, for the grid's rows. Missing corners are null. */
const rows = computed(() => {
  const grid: Array<Array<ActivityDay | null>> = Array.from({ length: 7 }, () => Array<ActivityDay | null>(layout.value.weeks).fill(null))
  for (const day of layout.value.days) grid[day.row]![day.week] = day
  return grid
})
const byDate = computed(() => new Map(layout.value.days.map((day) => [day.date, day])))

const monthName = computed(() => new Intl.DateTimeFormat(props.locale, { month: 'short', timeZone: 'UTC' }))
const dayName = computed(() => new Intl.DateTimeFormat(props.locale, { weekday: 'short', timeZone: 'UTC' }))
const fullDate = computed(() => new Intl.DateTimeFormat(props.locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }))
const at = (date: string) => new Date(`${date}T00:00:00Z`)
/** Row names: 4 January 2026 was a Sunday. */
const weekdays = computed(() => Array.from({ length: 7 }, (_, row) => dayName.value.format(new Date(Date.UTC(2026, 0, 4 + ((row + props.weekStart) % 7))))))

const describe = (day: ActivityDay) => `${fullDate.value.format(at(day.date))}: ${day.count === 0 && !props.format ? 'none' : writeCount(day.count)}`

/** The day that takes the one tab stop: the one last focused, or the latest. */
const focused = ref<string>()
const current = computed(() => (focused.value && byDate.value.has(focused.value) ? focused.value : layout.value.days[layout.value.days.length - 1]?.date))
/** The day under the pointer or focus, described under the grid. */
const shown = ref<ActivityDay>()

const root = ref<HTMLElement | null>(null)
const scroller = ref<HTMLElement | null>(null)

async function focusDate(date: string) {
  if (!byDate.value.has(date)) return
  focused.value = date
  shown.value = byDate.value.get(date)
  await nextTick()
  root.value?.querySelector<HTMLElement>(`[data-date="${date}"]`)?.focus()
}

function onKeydown(event: KeyboardEvent, day: ActivityDay) {
  const moves: Record<string, number> = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }
  if (event.key in moves) {
    event.preventDefault()
    void focusDate(shiftDate(day.date, moves[event.key]!))
  } else if (event.key === 'Home' || event.key === 'End') {
    event.preventDefault()
    // Along the row: the same weekday in the first or last week.
    const row = rows.value[day.row]!.filter((cell): cell is ActivityDay => cell !== null)
    void focusDate((event.key === 'Home' ? row[0] : row[row.length - 1])!.date)
  } else if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    emit('select', day)
  }
}

// Narrow screens show the most recent weeks first.
onMounted(() => {
  if (scroller.value) scroller.value.scrollLeft = scroller.value.scrollWidth
})
</script>

<template>
  <div class="er-activity">
    <p class="er-activity-summary">
      <slot name="summary" :total="layout.total" :max="layout.max">{{ writeCount(layout.total) }}</slot>
    </p>
    <div ref="scroller" class="er-activity-scroller">
      <div class="er-activity-board" :style="{ '--er-activity-weeks': layout.weeks }">
        <div class="er-activity-months" aria-hidden="true">
          <span v-for="month in layout.months" :key="`${month.year}-${month.month}`" :style="{ gridColumn: month.week + 1 }">
            {{ monthName.format(new Date(Date.UTC(month.year, month.month, 1))) }}
          </span>
        </div>
        <div class="er-activity-weekdays" aria-hidden="true">
          <span v-for="(name, row) in weekdays" :key="row">{{ row % 2 === 1 ? name : '' }}</span>
        </div>
        <div ref="root" class="er-activity-grid" role="grid" :aria-label="label" @pointerleave="shown = undefined">
          <div v-for="(row, index) in rows" :key="index" class="er-activity-row" role="row" :aria-label="weekdays[index]">
            <template v-for="(day, week) in row" :key="week">
              <div
                v-if="day"
                role="gridcell"
                class="er-activity-day"
                :data-date="day.date"
                :data-level="day.level"
                :tabindex="day.date === current ? 0 : -1"
                :aria-label="describe(day)"
                :style="{ gridColumn: week + 1, gridRow: index + 1 }"
                @pointerenter="shown = day"
                @focus="(focused = day.date), (shown = day)"
                @click="emit('select', day)"
                @keydown="onKeydown($event, day)"
              />
              <div v-else role="gridcell" class="er-activity-blank" aria-hidden="true" :style="{ gridColumn: week + 1, gridRow: index + 1 }" />
            </template>
          </div>
        </div>
      </div>
    </div>
    <div class="er-activity-footer">
      <p class="er-activity-detail" aria-hidden="true">{{ shown ? describe(shown) : ' ' }}</p>
      <div class="er-activity-legend" aria-hidden="true">
        <span>Less</span>
        <span v-for="level in 5" :key="level" class="er-activity-day" :data-level="level - 1" />
        <span>More</span>
      </div>
    </div>
  </div>
</template>

<style>
@layer components {
  .er-activity {
    --er-activity-cell: 0.6875rem;
    --er-activity-gap: 3px;
    display: grid;
    gap: 0.5rem;
    min-width: 0;
    font-size: 0.75rem;
  }

  .er-activity-summary {
    margin: 0;
    font-size: 0.875rem;
    font-weight: var(--er-weight-medium);
  }

  .er-activity-scroller {
    min-width: 0;
    overflow-x: auto;
    scrollbar-width: thin;
  }

  .er-activity-board {
    display: grid;
    grid-template-columns: auto auto;
    grid-template-rows: auto auto;
    column-gap: 0.375rem;
    row-gap: 0.25rem;
    width: max-content;
    padding: 2px;
  }

  .er-activity-months,
  .er-activity-grid {
    display: grid;
    grid-template-columns: repeat(var(--er-activity-weeks), var(--er-activity-cell));
    gap: var(--er-activity-gap);
  }

  .er-activity-months {
    grid-column: 2;
    color: var(--er-muted-foreground);
    line-height: 1;
  }

  .er-activity-months span {
    white-space: nowrap;
  }

  .er-activity-weekdays {
    display: grid;
    grid-template-rows: repeat(7, var(--er-activity-cell));
    gap: var(--er-activity-gap);
    color: var(--er-muted-foreground);
    line-height: var(--er-activity-cell);
  }

  .er-activity-grid {
    grid-template-rows: repeat(7, var(--er-activity-cell));
  }

  .er-activity-row {
    display: contents;
  }

  .er-activity-day {
    display: block;
    width: var(--er-activity-cell);
    height: var(--er-activity-cell);
    border-radius: 2px;
    background: color-mix(in oklab, var(--er-chart-1) var(--er-activity-strength), var(--er-muted));
    outline-offset: 1px;
    --er-activity-strength: 0%;
  }

  .er-activity-day[data-level='1'] {
    --er-activity-strength: 30%;
  }

  .er-activity-day[data-level='2'] {
    --er-activity-strength: 55%;
  }

  .er-activity-day[data-level='3'] {
    --er-activity-strength: 78%;
  }

  .er-activity-day[data-level='4'] {
    --er-activity-strength: 100%;
  }

  .er-activity-grid .er-activity-day:hover {
    outline: 1px solid var(--er-foreground);
  }

  .er-activity-grid .er-activity-day:focus-visible {
    outline: 2px solid var(--er-ring);
  }

  .er-activity-footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem 1rem;
    color: var(--er-muted-foreground);
  }

  .er-activity-detail {
    margin: 0;
  }

  .er-activity-legend {
    display: flex;
    align-items: center;
    gap: var(--er-activity-gap);
  }

  .er-activity-legend > span:first-child {
    margin-right: 0.25rem;
  }

  .er-activity-legend > span:last-child {
    margin-left: 0.25rem;
  }
}
</style>
