<script setup lang="ts" generic="T">
import { computed, nextTick, ref, shallowRef, useId } from 'vue'

const props = withDefaults(
  defineProps<{
    /** Accessible name of the list, e.g. "Playlist order". */
    label: string
    /** A property that is unique to each item, or a function giving one. Default "id". */
    itemKey?: string | ((item: T) => string | number)
    /** The item's name in announcements ("Ink moved to position 2 of 5"). Default: its label, title or name, or the item itself. */
    itemLabel?: (item: T) => string
    /**
     * Drag by a grip at the start of each row (the default), or by the whole row. A grip keeps the
     * rest of the row free for scrolling on touch screens and for buttons and links inside it.
     */
    handle?: boolean
    disabled?: boolean
  }>(),
  { itemKey: 'id', handle: true },
)

const emit = defineEmits<{
  /** An item ended up somewhere new. */
  move: [detail: { item: T; from: number; to: number }]
}>()

defineSlots<{
  /** The contents of a row. `moveUp` and `moveDown` are there for buttons of your own. */
  default?: (props: { item: T; index: number; moveUp: () => void; moveDown: () => void }) => unknown
}>()

const items = defineModel<T[]>({ required: true })

const uid = useId()
const root = ref<HTMLElement | null>(null)
const announcement = ref('')

function keyOf(item: T, index: number): string | number {
  if (typeof props.itemKey === 'function') return props.itemKey(item)
  if (item !== null && typeof item === 'object') {
    const value = (item as Record<string, unknown>)[props.itemKey]
    if (typeof value === 'string' || typeof value === 'number') return value
  }
  return typeof item === 'string' || typeof item === 'number' ? item : index
}

function nameOf(item: T): string {
  if (props.itemLabel) return props.itemLabel(item)
  if (item !== null && typeof item === 'object') {
    const record = item as Record<string, unknown>
    for (const field of ['label', 'title', 'name']) if (typeof record[field] === 'string') return record[field] as string
  }
  return String(item)
}

/** Moves the item at `from` so that it ends up at `to`, then puts focus back on it. */
async function move(from: number, to: number, refocus = true) {
  const list = items.value
  to = Math.max(0, Math.min(list.length - 1, to))
  if (from === to || props.disabled) return
  const item = list[from]!
  const next = list.slice()
  next.splice(from, 1)
  next.splice(to, 0, item)
  items.value = next
  emit('move', { item, from, to })
  announcement.value = `${nameOf(item)} moved to position ${to + 1} of ${next.length}.`
  if (!refocus) return
  // Moving an element in the page can take focus off it, so put it back.
  await nextTick()
  root.value?.querySelectorAll<HTMLElement>(':scope > .er-sortable-item')[to]?.focus()
}

/** Keyboard: Alt with the up or down arrow moves an item one place; Alt with Home or End, to either end. */
function onKeydown(event: KeyboardEvent, index: number) {
  if (!event.altKey) return
  const last = items.value.length - 1
  const to = { ArrowUp: index - 1, ArrowDown: index + 1, Home: 0, End: last }[event.key]
  if (to === undefined) return
  event.preventDefault()
  void move(index, to)
}

// ---- Pointer dragging: mouse, pen and touch alike ----

interface Drag {
  from: number
  pointer: number
  startY: number
  /** Where each row was when the drag began. */
  boxes: DOMRect[]
  /** How far the other rows step aside: the dragged row's height plus the gap. */
  step: number
}
// Shallow: it is replaced whole, never changed in place.
const drag = shallowRef<Drag>()
const offset = ref(0)
const target = ref(0)

function onPointerDown(event: PointerEvent, index: number) {
  if (props.disabled || drag.value || (event.pointerType === 'mouse' && event.button !== 0)) return
  const rows = Array.from(root.value?.querySelectorAll<HTMLElement>(':scope > .er-sortable-item') ?? [])
  const boxes = rows.map((row) => row.getBoundingClientRect())
  const box = boxes[index]!
  const gap = boxes.length > 1 ? Math.max(0, boxes[1]!.top - boxes[0]!.bottom) : 0
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  // Keep focus with the row being dragged, so the keyboard can carry on from there.
  rows[index]?.focus({ preventScroll: true })
  event.preventDefault()
  drag.value = { from: index, pointer: event.pointerId, startY: event.clientY, boxes, step: box.height + gap }
  offset.value = 0
  target.value = index
}

function onPointerMove(event: PointerEvent) {
  const current = drag.value
  if (!current || event.pointerId !== current.pointer) return
  const { boxes, from } = current
  // Keep the row within the list.
  const top = boxes[0]!.top - boxes[from]!.top
  const bottom = boxes[boxes.length - 1]!.bottom - boxes[from]!.bottom
  offset.value = Math.max(top, Math.min(bottom, event.clientY - current.startY))
  // The row lands below every other row whose middle it has passed.
  const middle = boxes[from]!.top + boxes[from]!.height / 2 + offset.value
  let to = 0
  boxes.forEach((box, index) => {
    if (index !== from && box.top + box.height / 2 < middle) to++
  })
  target.value = to
}

function onPointerUp(event: PointerEvent) {
  const current = drag.value
  if (!current || event.pointerId !== current.pointer) return
  drag.value = undefined
  void move(current.from, target.value, false)
}

function onPointerCancel(event: PointerEvent) {
  if (drag.value && event.pointerId === drag.value.pointer) drag.value = undefined
}

/** While dragging, the dragged row follows the pointer and the rows it passes step out of its way. */
function shift(index: number): string | undefined {
  const current = drag.value
  if (!current) return undefined
  if (index === current.from) return `translateY(${offset.value}px)`
  if (current.from < index && index <= target.value) return `translateY(${-current.step}px)`
  if (target.value <= index && index < current.from) return `translateY(${current.step}px)`
  return undefined
}

const keys = computed(() => items.value.map((item, index) => keyOf(item, index)))
</script>

<template>
  <div class="er-sortable" :data-dragging="drag ? '' : undefined" :data-disabled="disabled ? '' : undefined">
    <ul ref="root" class="er-sortable-list" role="list" :aria-label="label" :aria-describedby="disabled ? undefined : `${uid}-help`">
      <li
        v-for="(item, index) in items"
        :key="keys[index]"
        class="er-sortable-item"
        :tabindex="disabled ? undefined : 0"
        :aria-keyshortcuts="disabled ? undefined : 'Alt+ArrowUp Alt+ArrowDown Alt+Home Alt+End'"
        :data-active="drag?.from === index ? '' : undefined"
        :data-whole="!handle ? '' : undefined"
        :style="{ transform: shift(index) }"
        @keydown="onKeydown($event, index)"
        @pointerdown="!handle && onPointerDown($event, index)"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerCancel"
      >
        <span v-if="handle && !disabled" class="er-sortable-handle" aria-hidden="true" @pointerdown="onPointerDown($event, index)">
          <svg viewBox="0 0 24 24" fill="currentColor">
            <circle cx="9" cy="6" r="1.5" /><circle cx="15" cy="6" r="1.5" /><circle cx="9" cy="12" r="1.5" />
            <circle cx="15" cy="12" r="1.5" /><circle cx="9" cy="18" r="1.5" /><circle cx="15" cy="18" r="1.5" />
          </svg>
        </span>
        <div class="er-sortable-content">
          <slot :item="item" :index="index" :move-up="() => move(index, index - 1)" :move-down="() => move(index, index + 1)">{{ nameOf(item) }}</slot>
        </div>
      </li>
    </ul>
    <p :id="`${uid}-help`" class="er-sortable-sr">To move an item, focus it, hold Alt and press the up or down arrow.</p>
    <p class="er-sortable-sr" role="status">{{ announcement }}</p>
  </div>
</template>

<style>
@layer components {
  .er-sortable {
    position: relative;
  }

  .er-sortable-list {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .er-sortable-item {
    position: relative;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    min-height: var(--er-control-md);
    padding: 0.375rem 0.75rem 0.375rem 0.25rem;
    border: 1px solid var(--er-border);
    border-radius: var(--er-radius-md);
    background: var(--er-card);
    color: var(--er-card-foreground);
    font-size: 0.875rem;
  }

  .er-sortable-item[data-whole] {
    padding-left: 0.75rem;
    cursor: grab;
    touch-action: none;
    user-select: none;
  }

  .er-sortable-item:focus-visible {
    outline: 2px solid var(--er-ring);
    outline-offset: 1px;
  }

  /* Rows glide aside only while something is being dragged, so dropping does not replay the move. */
  .er-sortable[data-dragging] .er-sortable-item {
    transition: transform var(--er-duration) var(--er-ease);
  }

  .er-sortable[data-dragging] .er-sortable-item[data-active] {
    z-index: 1;
    box-shadow: var(--er-shadow-md);
    cursor: grabbing;
    transition: none;
  }

  .er-sortable-handle {
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 1.5rem;
    align-self: stretch;
    border-radius: calc(var(--er-radius-md) - 2px);
    color: var(--er-muted-foreground);
    cursor: grab;
    /* The grip takes touches for itself, so dragging it does not scroll the page. */
    touch-action: none;
  }

  .er-sortable-handle:hover {
    background: var(--er-muted);
    color: var(--er-foreground);
  }

  .er-sortable-handle svg {
    width: 1rem;
    height: 1rem;
  }

  .er-sortable-content {
    flex: 1;
    min-width: 0;
  }

  .er-sortable[data-disabled] .er-sortable-item {
    padding-left: 0.75rem;
    cursor: default;
  }

  .er-sortable-sr {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
}
</style>
