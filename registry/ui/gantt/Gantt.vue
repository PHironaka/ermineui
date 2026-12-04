<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { chartRange, conflicts, daysBetween, lastDay, moveTask, resizeTask, shiftDate, taskLength, type GanttTask } from './schedule'

const props = withDefaults(
  defineProps<{
    /** Accessible name of the chart. */
    label?: string
    /** How much one day takes: a day, a week or a month per column of the heading. */
    zoom?: 'day' | 'week' | 'month'
    /** Width of the task names, as any CSS length. */
    nameWidth?: string
    /** Days shown before the first task and after the last. */
    padding?: number
    /** The day to mark with a line, as 'YYYY-MM-DD'. Defaults to today. */
    today?: string
    /** Bars cannot be dragged or moved with the keyboard. */
    readonly?: boolean
    /** Language for the dates. */
    locale?: string
  }>(),
  { label: 'Schedule', zoom: 'day', nameWidth: '12rem', padding: 3, locale: 'en-US' },
)

const emit = defineEmits<{
  /** A task was moved or its length changed, by dragging or the keyboard. `tasks` already holds the change. */
  change: [task: GanttTask, before: GanttTask]
  /** A bar was pressed (clicked without dragging, or Enter). */
  open: [task: GanttTask]
}>()

/** The tasks, in the order they are listed. Moving a bar replaces its task in this array. */
const tasks = defineModel<GanttTask[]>('tasks', { required: true })

const ROW = 40
const id = useId()
const dayWidth = computed(() => ({ day: 36, week: 16, month: 5 })[props.zoom])
const todayDate = computed(() => props.today ?? new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 10))

/** The task being dragged, as it would be if the pointer were let go now. */
const draft = ref<GanttTask>()
const shown = computed(() => tasks.value.map((task) => (draft.value?.id === task.id ? draft.value : task)))
const range = computed(() => chartRange(shown.value, props.padding))
const late = computed(() => conflicts(shown.value))

// Groups keep the order in which they first appear; tasks without a group come first, under no heading.
const sections = computed(() => {
  const order: (string | undefined)[] = []
  const byGroup = new Map<string | undefined, GanttTask[]>()
  for (const task of shown.value) {
    if (!byGroup.has(task.group)) {
      byGroup.set(task.group, [])
      order.push(task.group)
    }
    byGroup.get(task.group)!.push(task)
  }
  order.sort((a, b) => Number(a !== undefined) - Number(b !== undefined))
  return order.map((group) => ({ group, tasks: byGroup.get(group)! }))
})
/** The row each task sits on, counting group headings as rows, for drawing the arrows. */
const rowOf = computed(() => {
  const rows = new Map<string, number>()
  let row = 0
  for (const section of sections.value) {
    if (section.group !== undefined) row++
    for (const task of section.tasks) rows.set(task.id, row++)
  }
  return { rows, count: row }
})

const x = (date: string) => daysBetween(range.value.start, date) * dayWidth.value
const barStyle = (task: GanttTask) => ({ left: `${x(task.start)}px`, width: `${taskLength(task) * dayWidth.value}px` })

const format = (date: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(props.locale, { ...options, timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`))
const short = (date: string) => format(date, { month: 'short', day: 'numeric' })
function describe(task: GanttTask) {
  const parts = [task.name]
  if (task.milestone) parts.push(`milestone on ${short(task.start)}`)
  else parts.push(`${short(task.start)} to ${short(lastDay(task))}`, `${taskLength(task)} ${taskLength(task) === 1 ? 'day' : 'days'}`)
  if (task.progress !== undefined) parts.push(`${Math.round(task.progress * 100)}% done`)
  const before = late.value.get(task.id)
  if (before) parts.push(`starts before ${before.join(' and ')} ends`)
  return parts.join(', ')
}

/** The two rows of the heading: months over days, months over weeks, or years over months. */
const heading = computed(() => {
  const { start, days } = range.value
  const top: { label: string; from: number; span: number }[] = []
  const bottom: { label: string; from: number; span: number; weekend?: boolean }[] = []
  const add = (list: typeof top, label: string, from: number) => {
    const previous = list[list.length - 1]
    if (previous && previous.label === label) previous.span++
    else list.push({ label, from, span: 1 })
  }
  for (let index = 0; index < days; index++) {
    const date = shiftDate(start, index)
    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay()
    if (props.zoom === 'month') {
      add(top, date.slice(0, 4), index)
      add(bottom, format(date, { month: 'short' }), index)
    } else {
      add(top, format(date, { month: 'long', year: 'numeric' }), index)
      if (props.zoom === 'day') bottom.push({ label: String(Number(date.slice(8))), from: index, span: 1, weekend: weekday === 0 || weekday === 6 })
      else if (weekday === 1 || index === 0) bottom.push({ label: short(date), from: index, span: 1 })
      else bottom[bottom.length - 1]!.span++
    }
  }
  return { top, bottom }
})

// Saturdays and Sundays are shaded in the day view: a stripe every seven days, lined up with the first Saturday.
const weekendStyle = computed(() => {
  if (props.zoom !== 'day' || !range.value.start) return {}
  const weekday = new Date(`${range.value.start}T00:00:00Z`).getUTCDay()
  const offset = ((6 - weekday + 7) % 7) * dayWidth.value
  const width = dayWidth.value
  return {
    backgroundImage: `repeating-linear-gradient(to right, var(--er-muted) 0 ${2 * width}px, transparent ${2 * width}px ${7 * width}px)`,
    backgroundPosition: `${offset}px 0`,
  }
})

const arrows = computed(() =>
  shown.value.flatMap((task) =>
    (task.dependsOn ?? []).flatMap((before) => {
      const from = shown.value.find((other) => other.id === before)
      if (!from) return []
      const x1 = x(lastDay(from)) + dayWidth.value
      const y1 = rowOf.value.rows.get(from.id)! * ROW + ROW / 2
      const x2 = x(task.start)
      const y2 = rowOf.value.rows.get(task.id)! * ROW + ROW / 2
      const bend = x1 + 8
      // When the bar starts too close (or before) for a straight elbow, the arrow drops to the gap above its row, runs back, then turns in.
      const d =
        x2 - 3 >= bend
          ? `M${x1} ${y1}H${bend}V${y2}H${x2 - 3}`
          : `M${x1} ${y1}H${bend}V${y2 + (y2 > y1 ? -ROW / 2 : ROW / 2)}H${x2 - 10}V${y2}H${x2 - 3}`
      return [{ key: `${before}-${task.id}`, late: late.value.has(task.id), d }]
    }),
  ),
)

const announcement = ref('')
function commit(next: GanttTask) {
  const index = tasks.value.findIndex((task) => task.id === next.id)
  const before = tasks.value[index]
  if (!before || (before.start === next.start && before.end === next.end)) return
  tasks.value = tasks.value.map((task, position) => (position === index ? next : task))
  announcement.value = next.milestone ? `${next.name} moved to ${short(next.start)}` : `${next.name}: ${short(next.start)} to ${short(lastDay(next))}`
  emit('change', next, before)
}

// Dragging: the middle of a bar moves it, its ends change its length. Without any movement it is a press.
let drag: { task: GanttTask; mode: 'move' | 'start' | 'end'; x: number; moved: boolean } | undefined
function onPointerDown(event: PointerEvent, task: GanttTask) {
  if (event.button !== 0) return
  const target = event.currentTarget as HTMLElement
  const handle = (event.target as HTMLElement).dataset.handle as 'start' | 'end' | undefined
  drag = { task, mode: props.readonly ? 'move' : (handle ?? 'move'), x: event.clientX, moved: false }
  target.setPointerCapture(event.pointerId)
}
function onPointerMove(event: PointerEvent) {
  if (!drag || props.readonly) return
  const days = Math.round((event.clientX - drag.x) / dayWidth.value)
  if (Math.abs(event.clientX - drag.x) > 3) drag.moved = true
  if (!drag.moved) return
  draft.value = drag.mode === 'move' ? moveTask(drag.task, days) : resizeTask(drag.task, drag.mode, days)
}
function onPointerUp() {
  if (!drag) return
  const { task, moved } = drag
  drag = undefined
  if (moved && draft.value) commit(draft.value)
  else if (!moved) emit('open', task)
  draft.value = undefined
}
function onPointerCancel() {
  drag = undefined
  draft.value = undefined
}

function onKeydown(event: KeyboardEvent, task: GanttTask) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    emit('open', task)
    return
  }
  if (props.readonly || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return
  event.preventDefault()
  const days = event.key === 'ArrowLeft' ? -1 : 1
  commit(event.shiftKey ? resizeTask(task, 'end', days) : moveTask(task, days))
}
</script>

<template>
  <div class="er-gantt" :style="{ '--er-gantt-day': `${dayWidth}px`, '--er-gantt-row': `${ROW}px`, '--er-gantt-names': nameWidth }" :data-zoom="zoom">
    <div class="er-gantt-scroll">
      <div class="er-gantt-inner" :style="{ width: `calc(${nameWidth} + ${range.days * dayWidth}px)` }">
        <div class="er-gantt-head" aria-hidden="true">
          <div class="er-gantt-corner">Task</div>
          <div class="er-gantt-scale" :style="{ width: `${range.days * dayWidth}px` }">
            <div class="er-gantt-tier">
              <span v-for="cell in heading.top" :key="`t${cell.from}`" :style="{ left: `${cell.from * dayWidth}px`, width: `${cell.span * dayWidth}px` }">
                <span class="er-gantt-tier-label">{{ cell.label }}</span>
              </span>
            </div>
            <div class="er-gantt-tier" data-tier="bottom">
              <span
                v-for="cell in heading.bottom"
                :key="`b${cell.from}`"
                :style="{ left: `${cell.from * dayWidth}px`, width: `${cell.span * dayWidth}px` }"
                :data-weekend="cell.weekend || undefined"
                >{{ cell.label }}</span
              >
            </div>
          </div>
        </div>

        <div class="er-gantt-body" :style="{ height: `${rowOf.count * ROW}px` }">
          <div class="er-gantt-backdrop" :style="{ left: nameWidth, width: `${range.days * dayWidth}px`, ...weekendStyle }" aria-hidden="true">
            <div
              v-if="range.start && todayDate >= range.start && todayDate <= range.end"
              class="er-gantt-today"
              :style="{ left: `${x(todayDate) + dayWidth / 2}px` }"
            />
          </div>
          <svg class="er-gantt-arrows" :style="{ left: nameWidth }" :width="range.days * dayWidth" :height="rowOf.count * ROW" aria-hidden="true">
            <defs>
              <marker :id="`${id}-head`" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M0 0L6 3L0 6z" fill="context-stroke" />
              </marker>
            </defs>
            <path v-for="arrow in arrows" :key="arrow.key" :d="arrow.d" :data-late="arrow.late || undefined" :marker-end="`url(#${id}-head)`" />
          </svg>

          <section v-for="(section, number) in sections" :key="section.group ?? ''" class="er-gantt-section">
            <p v-if="section.group !== undefined" :id="`${id}-group-${number}`" class="er-gantt-group">{{ section.group }}</p>
            <ul class="er-gantt-list" :aria-label="section.group === undefined ? label : undefined" :aria-labelledby="section.group === undefined ? undefined : `${id}-group-${number}`">
              <li v-for="task in section.tasks" :key="task.id" class="er-gantt-row">
                <span class="er-gantt-name" :title="task.name">{{ task.name }}</span>
                <span class="er-gantt-track">
                  <button
                    type="button"
                    class="er-gantt-bar"
                    :style="barStyle(task)"
                    :aria-label="describe(task)"
                    :aria-describedby="readonly ? undefined : `${id}-keys`"
                    :data-milestone="task.milestone || undefined"
                    :data-late="late.has(task.id) || undefined"
                    :data-dragging="draft?.id === task.id || undefined"
                    @pointerdown="onPointerDown($event, task)"
                    @pointermove="onPointerMove"
                    @pointerup="onPointerUp"
                    @pointercancel="onPointerCancel"
                    @keydown="onKeydown($event, task)"
                    @click.prevent
                  >
                    <span v-if="!task.milestone && task.progress" class="er-gantt-progress" :style="{ width: `${Math.min(1, task.progress) * 100}%` }" />
                    <template v-if="!readonly && !task.milestone">
                      <span class="er-gantt-handle" data-handle="start" />
                      <span class="er-gantt-handle" data-handle="end" />
                    </template>
                  </button>
                </span>
              </li>
            </ul>
          </section>
        </div>
      </div>
    </div>
    <p v-if="!readonly" :id="`${id}-keys`" hidden>Left and right arrows move the task by a day. With Shift, they change its last day. Enter opens it.</p>
    <p class="er-gantt-status" role="status">{{ announcement }}</p>
  </div>
</template>

<style>
@layer components {
  .er-gantt {
    position: relative;
    min-width: 0;
    border: 1px solid var(--er-border);
    border-radius: var(--er-radius-lg);
    background: var(--er-background);
    font-size: 0.875rem;
  }

  .er-gantt-scroll {
    overflow-x: auto;
    border-radius: inherit;
  }

  .er-gantt-inner {
    min-width: 100%;
  }

  .er-gantt-head {
    position: sticky;
    top: 0;
    z-index: 3;
    display: flex;
    border-bottom: 1px solid var(--er-border);
    background: var(--er-background);
  }

  .er-gantt-corner {
    position: sticky;
    left: 0;
    z-index: 1;
    display: flex;
    flex: none;
    align-items: flex-end;
    width: var(--er-gantt-names);
    padding: var(--er-space-2) var(--er-space-3);
    border-right: 1px solid var(--er-border);
    background: var(--er-background);
    color: var(--er-muted-foreground);
    font-size: 0.75rem;
    font-weight: var(--er-weight-medium);
  }

  .er-gantt-scale {
    flex: none;
  }

  .er-gantt-tier {
    position: relative;
    height: var(--er-space-6);
  }

  .er-gantt-tier > span {
    position: absolute;
    top: 0;
    bottom: 0;
    display: flex;
    align-items: center;
    overflow: hidden;
    border-left: 1px solid var(--er-border);
    white-space: nowrap;
  }

  .er-gantt-tier:first-child > span {
    font-weight: var(--er-weight-medium);
  }

  /* The month's name stays in view while its first days scroll away under the names column. */
  .er-gantt-tier-label {
    position: sticky;
    left: var(--er-gantt-names);
    padding: 0 var(--er-space-2);
  }

  .er-gantt-tier[data-tier='bottom'] > span {
    justify-content: center;
    color: var(--er-muted-foreground);
    font-size: 0.75rem;
    font-variant-numeric: tabular-nums;
  }

  .er-gantt[data-zoom='week'] .er-gantt-tier[data-tier='bottom'] > span,
  .er-gantt[data-zoom='month'] .er-gantt-tier[data-tier='bottom'] > span {
    justify-content: flex-start;
    padding-left: var(--er-space-1);
  }

  .er-gantt-body {
    position: relative;
  }

  .er-gantt-backdrop,
  .er-gantt-arrows {
    position: absolute;
    top: 0;
    bottom: 0;
    pointer-events: none;
  }

  .er-gantt-today {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 2px;
    margin-left: -1px;
    background: var(--er-destructive);
  }

  .er-gantt-arrows {
    z-index: 1;
    overflow: visible;
  }

  .er-gantt-arrows path {
    fill: none;
    stroke: var(--er-muted-foreground);
    stroke-width: 1.5;
  }

  .er-gantt-arrows path[data-late] {
    stroke: var(--er-destructive);
    stroke-dasharray: 4 3;
  }

  .er-gantt-group {
    position: sticky;
    left: 0;
    z-index: 2;
    display: flex;
    align-items: center;
    width: var(--er-gantt-names);
    height: var(--er-gantt-row);
    margin: 0;
    padding: 0 var(--er-space-3);
    border-right: 1px solid var(--er-border);
    background: var(--er-background);
    color: var(--er-muted-foreground);
    font-size: 0.75rem;
    font-weight: var(--er-weight-semibold);
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .er-gantt-list {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .er-gantt-row {
    display: flex;
    height: var(--er-gantt-row);
  }

  .er-gantt-name {
    position: sticky;
    left: 0;
    z-index: 2;
    flex: none;
    width: var(--er-gantt-names);
    overflow: hidden;
    padding: 0 var(--er-space-3);
    border-right: 1px solid var(--er-border);
    background: var(--er-background);
    line-height: var(--er-gantt-row);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .er-gantt-track {
    position: relative;
    flex: 1;
  }

  .er-gantt-bar {
    position: absolute;
    top: 25%;
    height: 50%;
    min-width: var(--er-gantt-day);
    overflow: hidden;
    padding: 0;
    border: 0;
    border-radius: var(--er-radius-sm);
    background: color-mix(in oklch, var(--er-primary) 45%, var(--er-background));
    cursor: grab;
    touch-action: pan-y;
  }

  .er-gantt-bar:focus-visible {
    z-index: 1;
    outline: 2px solid var(--er-ring);
    outline-offset: 2px;
  }

  .er-gantt-bar[data-dragging] {
    cursor: grabbing;
    box-shadow: var(--er-shadow-md);
  }

  .er-gantt-bar[data-late] {
    outline: 2px dashed var(--er-destructive);
    outline-offset: 1px;
  }

  .er-gantt-progress {
    position: absolute;
    inset: 0 auto 0 0;
    background: var(--er-primary);
  }

  .er-gantt-handle {
    position: absolute;
    top: 0;
    bottom: 0;
    width: var(--er-space-2);
    cursor: ew-resize;
  }

  .er-gantt-handle[data-handle='start'] {
    left: 0;
  }

  .er-gantt-handle[data-handle='end'] {
    right: 0;
  }

  .er-gantt-bar[data-milestone] {
    overflow: visible;
    min-width: 0;
    background: transparent;
  }

  .er-gantt-bar[data-milestone]::before {
    position: absolute;
    top: 50%;
    left: 50%;
    width: calc(var(--er-gantt-row) * 0.4);
    aspect-ratio: 1;
    border-radius: 2px;
    background: var(--er-foreground);
    content: '';
    translate: -50% -50%;
    rotate: 45deg;
  }

  .er-gantt-status {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
}
</style>
