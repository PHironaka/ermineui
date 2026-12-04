<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { Button } from '../button'
import { CopyButton } from '../copy-button'
import { SearchInput } from '../input-group'
import { Toggle } from '../toggle'
import { ToggleGroup, ToggleGroupItem } from '../toggle-group'
import { guessLevel, parseAnsi, stripAnsi, type AnsiSegment, type LogLevel } from './ansi'
import type { LogLine } from './types'

const props = withDefaults(
  defineProps<{
    /** The lines, oldest first. Plain strings are fine; ANSI colour codes in them are shown as colour. */
    lines: readonly (string | LogLine)[]
    /** Accessible name of the scrolling area. */
    label?: string
    /** Height of the scrolling area, as any CSS length. */
    height?: string
    /** Show a number before each line. */
    lineNumbers?: boolean
    /** Language for the times. */
    locale?: string
  }>(),
  { label: 'Log', height: '20rem', lineNumbers: true, locale: 'en-US' },
)

/** Keep the newest line in view as lines arrive. Scrolling up turns it off; back to the bottom turns it on. */
const follow = defineModel<boolean>('follow', { default: true })
/** What is searched for. Matching lines are marked, and Enter moves between them. */
const search = defineModel<string>('search', { default: '' })
/** Which lines show: all, warnings and errors, or errors only. */
const level = defineModel<'all' | 'warn' | 'error'>('level', { default: 'all' })

// Rows are a fixed height so only the ones in view need drawing, however long the log gets.
const ROW = 20
const id = useId()
const viewport = ref<HTMLElement | null>(null)
const scrollTop = ref(0)
const viewportHeight = ref(0)

interface Row {
  number: number
  raw: string
  plain: string
  level?: LogLevel
  time?: string
}

const all = computed<Row[]>(() =>
  props.lines.map((line, index) => {
    const entry = typeof line === 'string' ? { text: line } : line
    return { number: index + 1, raw: entry.text, plain: stripAnsi(entry.text), level: entry.level ?? guessLevel(entry.text), time: entry.time }
  }),
)
const rows = computed(() =>
  level.value === 'all' ? all.value : all.value.filter((row) => row.level === 'error' || (level.value === 'warn' && row.level === 'warn')),
)

const query = computed(() => search.value.trim().toLowerCase())
/** Positions in `rows` of the lines that match the search. */
const matches = computed(() => (query.value ? rows.value.flatMap((row, index) => (row.plain.toLowerCase().includes(query.value) ? [index] : [])) : []))
const current = ref(0)
watch(query, () => {
  current.value = 0
  if (matches.value.length) reveal(matches.value[0]!)
})

function step(direction: 1 | -1) {
  const count = matches.value.length
  if (!count) return
  current.value = (current.value + direction + count) % count
  reveal(matches.value[current.value]!)
}

function onSearchKeydown(event: KeyboardEvent) {
  if (event.key !== 'Enter') return
  event.preventDefault()
  step(event.shiftKey ? -1 : 1)
}

/** Scroll a row to the middle of the view, which stops following. */
function reveal(index: number) {
  const el = viewport.value
  if (!el) return
  follow.value = false
  programmatic = true
  requestAnimationFrame(() => requestAnimationFrame(() => (programmatic = false)))
  el.scrollTop = Math.max(0, index * ROW - (el.clientHeight - ROW) / 2)
  scrollTop.value = el.scrollTop
}

const range = computed(() => {
  const start = Math.max(0, Math.floor(scrollTop.value / ROW) - 10)
  const end = Math.min(rows.value.length, Math.ceil((scrollTop.value + viewportHeight.value) / ROW) + 10)
  return { start, end }
})
const visible = computed(() => rows.value.slice(range.value.start, range.value.end).map((row, offset) => ({ row, index: range.value.start + offset })))

// Lines that arrived while not following, counted on the "new lines" button.
const unseen = ref(0)
watch(
  () => rows.value.length,
  async (length, before) => {
    if (follow.value) {
      await nextTick()
      toBottom()
    } else if (length > before) unseen.value += length - before
  },
)
watch(follow, (on) => {
  if (on) nextTick(toBottom)
})

function toBottom() {
  const el = viewport.value
  if (!el) return
  el.scrollTop = el.scrollHeight
  scrollTop.value = el.scrollTop
  unseen.value = 0
}

function jumpToLatest() {
  follow.value = true
  toBottom()
}

// Set while a search result is being scrolled to, so reaching the bottom that way does not turn following back on.
let programmatic = false
function onScroll() {
  const el = viewport.value!
  scrollTop.value = el.scrollTop
  if (programmatic) return
  const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < ROW
  if (atBottom !== follow.value) follow.value = atBottom
  if (atBottom) unseen.value = 0
}

let observer: ResizeObserver | undefined
onMounted(() => {
  const el = viewport.value!
  viewportHeight.value = el.clientHeight
  observer = new ResizeObserver(() => {
    viewportHeight.value = el.clientHeight
  })
  observer.observe(el)
  if (follow.value) toBottom()
})
onBeforeUnmount(() => observer?.disconnect())

/** A row's runs, with the parts that match the search cut out and marked. */
function pieces(row: Row): (AnsiSegment & { mark?: boolean })[] {
  const segments = parseAnsi(row.raw)
  if (!query.value) return segments
  const result: (AnsiSegment & { mark?: boolean })[] = []
  const lower = row.plain.toLowerCase()
  const marks: [number, number][] = []
  for (let at = lower.indexOf(query.value); at !== -1; at = lower.indexOf(query.value, at + query.value.length)) marks.push([at, at + query.value.length])
  let offset = 0
  for (const segment of segments) {
    let cut = 0
    const end = offset + segment.text.length
    for (const [from, to] of marks) {
      if (to <= offset + cut || from >= end) continue
      const start = Math.max(from, offset + cut) - offset
      const stop = Math.min(to, end) - offset
      if (start > cut) result.push({ ...segment, text: segment.text.slice(cut, start) })
      result.push({ ...segment, text: segment.text.slice(start, stop), mark: true })
      cut = stop
    }
    if (cut < segment.text.length) result.push({ ...segment, text: segment.text.slice(cut) })
    offset = end
  }
  return result
}

const timeOf = (time?: string) =>
  time ? new Intl.DateTimeFormat(props.locale, { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(new Date(time)) : ''
const hasTimes = computed(() => all.value.some((row) => row.time))
const numberWidth = computed(() => `${String(all.value.length).length + 1}ch`)
const copyText = computed(() => rows.value.map((row) => row.plain).join('\n'))

const status = computed(() => {
  const parts = [`${rows.value.length.toLocaleString('en-US')} ${rows.value.length === 1 ? 'line' : 'lines'}`]
  if (level.value !== 'all') parts[0] += ` of ${all.value.length.toLocaleString('en-US')}`
  if (query.value) parts.push(matches.value.length ? `match ${current.value + 1} of ${matches.value.length}` : 'no matches')
  return parts.join(', ')
})
const currentRow = computed(() => (query.value && matches.value.length ? matches.value[current.value] : undefined))

defineExpose({ jumpToLatest, scrollToLine: (number: number) => reveal(Math.max(0, rows.value.findIndex((row) => row.number >= number))) })
</script>

<template>
  <div class="er-log-viewer" :style="{ '--er-log-viewer-row': `${ROW}px`, '--er-log-viewer-number': numberWidth }">
    <div class="er-log-viewer-toolbar">
      <SearchInput v-model="search" :aria-label="`Search ${label}`" placeholder="Search" @keydown="onSearchKeydown" />
      <div v-if="query" class="er-log-viewer-steps">
        <Button variant="ghost" size="icon" aria-label="Previous match" :disabled="!matches.length" @click="step(-1)">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6" /></svg>
        </Button>
        <Button variant="ghost" size="icon" aria-label="Next match" :disabled="!matches.length" @click="step(1)">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
        </Button>
      </div>
      <ToggleGroup v-model="level" size="sm" aria-label="Show">
        <ToggleGroupItem value="all">All</ToggleGroupItem>
        <ToggleGroupItem value="warn">Warnings</ToggleGroupItem>
        <ToggleGroupItem value="error">Errors</ToggleGroupItem>
      </ToggleGroup>
      <Toggle v-model="follow" size="sm" variant="outline">Follow</Toggle>
      <CopyButton :value="copyText" :label="`Copy ${rows.length === all.length ? 'log' : 'shown lines'}`" />
    </div>

    <div class="er-log-viewer-frame">
      <div
        :id="`${id}-viewport`"
        ref="viewport"
        class="er-log-viewer-viewport"
        role="region"
        :aria-label="label"
        :aria-describedby="`${id}-status`"
        tabindex="0"
        :style="{ height }"
        @scroll="onScroll"
      >
        <div class="er-log-viewer-spacer" :style="{ height: `${rows.length * ROW}px` }">
          <div
            v-for="{ row, index } in visible"
            :key="row.number"
            class="er-log-viewer-row"
            :style="{ transform: `translateY(${index * ROW}px)` }"
            :data-level="row.level"
            :data-current="currentRow === index || undefined"
          >
            <span v-if="lineNumbers" class="er-log-viewer-number" aria-hidden="true">{{ row.number }}</span>
            <time v-if="hasTimes" class="er-log-viewer-time" :datetime="row.time">{{ timeOf(row.time) }}</time>
            <span class="er-log-viewer-text"
              ><component
                :is="piece.mark ? 'mark' : 'span'"
                v-for="(piece, position) in pieces(row)"
                :key="position"
                :data-color="piece.color"
                :data-bold="piece.bold || undefined"
                :data-dim="piece.dim || undefined"
                :data-italic="piece.italic || undefined"
                :data-underline="piece.underline || undefined"
                >{{ piece.text }}</component
              ></span
            >
          </div>
          <p v-if="!rows.length" class="er-log-viewer-empty">{{ all.length ? 'No lines at this level.' : 'Nothing logged yet.' }}</p>
        </div>
      </div>
      <Button v-if="!follow && unseen > 0" class="er-log-viewer-latest" size="sm" @click="jumpToLatest">
        {{ unseen === 1 ? '1 new line' : `${unseen.toLocaleString('en-US')} new lines` }}
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M19 12l-7 7-7-7" /></svg>
      </Button>
    </div>
    <p :id="`${id}-status`" class="er-log-viewer-status" role="status">{{ status }}{{ follow ? ', following' : '' }}</p>
  </div>
</template>

<style>
@layer components {
  .er-log-viewer {
    display: grid;
    gap: var(--er-space-2);
    min-width: 0;
  }

  .er-log-viewer-toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--er-space-2);
  }

  .er-log-viewer-toolbar > .er-search-input {
    flex: 1 1 calc(var(--er-space-unit) * 48);
  }

  .er-log-viewer-steps {
    display: flex;
  }

  .er-log-viewer-frame {
    position: relative;
  }

  .er-log-viewer-viewport {
    overflow: auto;
    border: 1px solid var(--er-border);
    border-radius: var(--er-radius-md);
    background: var(--er-muted);
    color: var(--er-foreground);
    font-family: var(--er-font-mono);
    font-size: 0.8125rem;
    overscroll-behavior: contain;
  }

  .er-log-viewer-viewport:focus-visible {
    outline: 2px solid var(--er-ring);
    outline-offset: 2px;
  }

  .er-log-viewer-spacer {
    position: relative;
    min-width: max-content;
  }

  .er-log-viewer-row {
    position: absolute;
    top: 0;
    left: 0;
    display: flex;
    gap: var(--er-space-3);
    min-width: 100%;
    height: var(--er-log-viewer-row);
    padding: 0 var(--er-space-3);
    border-left: 2px solid transparent;
    line-height: var(--er-log-viewer-row);
    white-space: pre;
  }

  .er-log-viewer-row[data-level='error'] {
    border-left-color: var(--er-ansi-red);
  }

  .er-log-viewer-row[data-level='warn'] {
    border-left-color: var(--er-ansi-yellow);
  }

  .er-log-viewer-row[data-current] {
    background: var(--er-accent);
  }

  .er-log-viewer-number {
    flex: none;
    width: var(--er-log-viewer-number);
    color: var(--er-muted-foreground);
    text-align: right;
    user-select: none;
  }

  .er-log-viewer-time {
    flex: none;
    color: var(--er-muted-foreground);
  }

  .er-log-viewer-text [data-color='black'] { color: var(--er-ansi-black); }
  .er-log-viewer-text [data-color='red'] { color: var(--er-ansi-red); }
  .er-log-viewer-text [data-color='green'] { color: var(--er-ansi-green); }
  .er-log-viewer-text [data-color='yellow'] { color: var(--er-ansi-yellow); }
  .er-log-viewer-text [data-color='blue'] { color: var(--er-ansi-blue); }
  .er-log-viewer-text [data-color='magenta'] { color: var(--er-ansi-magenta); }
  .er-log-viewer-text [data-color='cyan'] { color: var(--er-ansi-cyan); }
  .er-log-viewer-text [data-color='white'] { color: var(--er-ansi-white); }
  .er-log-viewer-text [data-bold] { font-weight: var(--er-weight-semibold); }
  .er-log-viewer-text [data-italic] { font-style: italic; }
  .er-log-viewer-text [data-underline] { text-decoration: underline; }
  /* Dim text would drop below a readable contrast, so it is shown in italics' quieter cousin: the muted colour. */
  .er-log-viewer-text [data-dim]:not([data-color]) { color: var(--er-muted-foreground); }

  .er-log-viewer-text mark {
    border-radius: 2px;
    background: transparent;
    color: inherit;
    text-decoration: underline 2px var(--er-ring);
    text-underline-offset: 3px;
  }

  .er-log-viewer-row[data-current] mark {
    background: var(--er-primary);
    color: var(--er-primary-foreground);
    text-decoration: none;
  }

  .er-log-viewer-empty {
    margin: 0;
    padding: var(--er-space-4);
    color: var(--er-muted-foreground);
    font-family: var(--er-font-sans);
    font-size: 0.875rem;
  }

  .er-log-viewer .er-log-viewer-latest {
    position: absolute;
    bottom: var(--er-space-3);
    left: 50%;
    translate: -50% 0;
    box-shadow: var(--er-shadow-md);
  }

  .er-log-viewer-status {
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 0.8125rem;
  }
}
</style>
