<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, reactive, ref, useId, watch } from 'vue'
import { useFloating } from '../../lib/floating'
import { useLayer } from '../../lib/layer'
import { Portal } from '../../lib/primitive'
import { provideCombobox } from './context'

// Attributes such as id and aria-invalid go to the input, so <Label for="..."> works.
defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    /** Submit the value with a form under this name. */
    name?: string
    disabled?: boolean
    placeholder?: string
    /**
     * Filter the options by what is typed. Set it to `false` when the options come from a search
     * of your own (see the `search` event), so the component shows whatever items you render.
     */
    filter?: boolean
    /** Show "Loading…" in the list, while a search is running. */
    loading?: boolean
    /** How long typing has to pause, in milliseconds, before `search` fires. */
    searchDelay?: number
  }>(),
  { filter: true, searchDelay: 250 },
)

const emit = defineEmits<{
  /**
   * What the user has typed, once they pause; an empty string when the list opens. The signal aborts when a newer search starts, so a
   * slow answer to an old query can be dropped: pass it to `fetch`, or check `signal.aborted`.
   */
  search: [query: string, signal: AbortSignal]
}>()

defineSlots<{
  default?: () => unknown
  /** Shown when nothing matches. */
  empty?: () => unknown
  /** Shown while `loading` is set. */
  loading?: () => unknown
}>()

const value = defineModel<string>()
const open = defineModel<boolean>('open', { default: false })

const anchor = ref<HTMLElement | null>(null)
const list = ref<HTMLElement | null>(null)
const listId = useId()
const labels = reactive(new Map<string, string>())
let timer: ReturnType<typeof setTimeout> | undefined
let controller: AbortController | undefined
/** Typing has paused for less than `searchDelay`: a search is about to start, so the list waits too. */
const waiting = ref(false)
const busy = computed(() => props.loading || waiting.value)
/** Labels of options chosen before, so a choice keeps its label after a new search removes its item. */
const remembered = reactive(new Map<string, string>())
const activeId = ref<string>()

/** What is in the input: the chosen option's label, or whatever the user is typing. */
const text = ref('')
/** Only filter once the user types — opening the list with a value chosen shows every option. */
const filtering = ref(false)

const labelOf = (option: string) => labels.get(option) ?? remembered.get(option) ?? option
const isSelected = (option: string) => value.value === option

const selectedLabel = computed(() => (value.value === undefined || value.value === '' ? '' : labelOf(value.value)))
const query = computed(() => (filtering.value ? text.value.trim().toLowerCase() : ''))
const matches = (label: string) => !props.filter || label.toLowerCase().includes(query.value)
const visibleCount = computed(() => [...labels.values()].filter(matches).length)
const empty = computed(() => !busy.value && visibleCount.value === 0)
/** Said aloud while typing: the list changes on screen, but focus stays in the input and nothing else reports it. */
const status = computed(() => {
  if (!open.value || !filtering.value) return ''
  if (busy.value) return 'Loading'
  const count = visibleCount.value
  return count === 0 ? 'No results' : `${count} ${count === 1 ? 'result' : 'results'}`
})

watch(
  selectedLabel,
  (label) => {
    if (!open.value) text.value = label
  },
  { immediate: true },
)

// A new set of options (from a search) moves the highlight to the first one.
watch(visibleCount, async () => {
  if (!open.value) return
  await nextTick()
  const items = options()
  if (!items.some((item) => item.id === activeId.value)) setActive(items[0])
})

function options(): HTMLElement[] {
  return Array.from(
    list.value?.querySelectorAll<HTMLElement>('[role="option"]:not([data-disabled]):not([data-hidden])') ?? [],
  )
}

function setActive(option: HTMLElement | undefined) {
  activeId.value = option?.id
  option?.scrollIntoView({ block: 'nearest' })
}

async function show() {
  if (props.disabled || open.value) return
  open.value = true
  // With a search of your own, opening asks for the first options.
  if (!props.filter) startSearch('')
  await nextTick()
  const items = options()
  setActive(items.find((item) => item.getAttribute('aria-selected') === 'true') ?? items[0])
}

function select(next: string) {
  remembered.set(next, labelOf(next))
  value.value = next
  text.value = labelOf(next)
  open.value = false
  filtering.value = false
  activeId.value = undefined
}

/** Close without choosing: an emptied input clears the value, anything else goes back to the chosen label. */
function close() {
  if (!open.value) return
  const cleared = text.value.trim() === ''
  if (cleared) value.value = undefined
  text.value = cleared ? '' : selectedLabel.value
  open.value = false
  filtering.value = false
  activeId.value = undefined
}

function startSearch(term: string, delay = 0) {
  clearTimeout(timer)
  const run = () => {
    waiting.value = false
    controller?.abort()
    controller = new AbortController()
    emit('search', term, controller.signal)
  }
  if (delay > 0) {
    waiting.value = !props.filter
    timer = setTimeout(run, delay)
  } else run()
}

onBeforeUnmount(() => {
  clearTimeout(timer)
  controller?.abort()
})

async function onInput(event: Event) {
  text.value = (event.target as HTMLInputElement).value
  filtering.value = true
  if (!props.disabled) open.value = true
  startSearch(text.value.trim(), props.searchDelay)
  await nextTick()
  setActive(options()[0])
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    if (!open.value) {
      show()
      return
    }
    const items = options()
    const current = items.findIndex((item) => item.id === activeId.value)
    const last = items.length - 1
    if (event.key === 'ArrowDown') setActive(items[current === last ? 0 : current + 1])
    else setActive(items[current <= 0 ? last : current - 1])
  } else if (event.key === 'Enter' && open.value) {
    // Keeps Enter from submitting the form while the list is open.
    event.preventDefault()
    options()
      .find((item) => item.id === activeId.value)
      ?.click()
  }
}

provideCombobox({ isSelected, select, labels, matches, activeId })

useFloating(anchor, list, open, { side: 'bottom', align: 'start', sideOffset: 4 })
useLayer(list, open, {
  ignore: () => [anchor.value],
  onDismiss: close,
  // Focus never leaves the input; the highlighted option is tracked with aria-activedescendant.
  initialFocus: () => false,
  restoreFocus: false,
})
</script>

<template>
  <div ref="anchor" class="er-combobox">
    <input
      v-bind="$attrs"
      type="text"
      role="combobox"
      class="er-combobox-input"
      autocomplete="off"
      aria-autocomplete="list"
      :aria-expanded="open"
      :aria-controls="listId"
      :aria-activedescendant="open ? activeId : undefined"
      :aria-busy="busy || undefined"
      :placeholder="placeholder"
      :disabled="disabled"
      :value="text"
      @input="onInput"
      @keydown="onKeydown"
      @click="show"
      @blur="close"
    />
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="m7 15 5 5 5-5M7 9l5-5 5 5" />
    </svg>
    <span class="er-combobox-status" role="status">{{ status }}</span>
  </div>

  <Portal>
    <!-- Stays mounted while closed so each item can register its label. Pressing here must not blur the input. -->
    <div
      :id="listId"
      ref="list"
      role="listbox"
      class="er-floating er-combobox-content"
      :aria-busy="busy || undefined"
      :data-state="open ? 'open' : 'closed'"
      @mousedown.prevent
    >
      <slot />
      <div v-if="busy" class="er-combobox-empty">
        <slot name="loading">Loading…</slot>
      </div>
      <div v-else-if="empty" class="er-combobox-empty">
        <slot name="empty">No results.</slot>
      </div>
    </div>
  </Portal>

  <input v-if="name" type="hidden" :name="name" :value="value ?? ''" :disabled="disabled" />
</template>

<style>
@layer components {
  .er-combobox {
    position: relative;
    width: 100%;
  }

  .er-combobox-input {
    display: block;
    width: 100%;
    min-width: 0;
    height: var(--er-control-md);
    padding: 0 2.25rem 0 0.75rem;
    border: 1px solid var(--er-input);
    border-radius: var(--er-radius-control);
    background: var(--er-input-background);
    color: var(--er-foreground);
    font-family: inherit;
    /* 16px stops iOS from zooming the page when the field is focused. */
    font-size: 1rem;
    line-height: 1.25rem;
    text-overflow: ellipsis;
    box-shadow: var(--er-shadow-xs);
    transition:
      border-color var(--er-duration),
      outline-color var(--er-duration);
  }

  @media (min-width: 48rem) {
    .er-combobox-input {
      font-size: 0.875rem;
    }
  }

  .er-combobox-input::placeholder {
    color: var(--er-muted-foreground);
  }

  .er-combobox-input:focus-visible {
    border-color: var(--er-ring);
    outline: 2px solid color-mix(in oklab, var(--er-ring) 45%, transparent);
    outline-offset: 0;
  }

  .er-combobox-input:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .er-combobox-input[aria-invalid='true'] {
    border-color: var(--er-destructive);
  }

  .er-combobox > svg {
    position: absolute;
    top: 50%;
    right: 0.75rem;
    width: 1rem;
    height: 1rem;
    color: var(--er-muted-foreground);
    transform: translateY(-50%);
    pointer-events: none;
  }

  .er-combobox-status {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .er-combobox-content {
    min-width: max(8rem, var(--er-anchor-width, 8rem));
    max-height: min(20rem, var(--er-available-size, 20rem));
    padding: 0.25rem;
    border: 1px solid var(--er-border);
    border-radius: var(--er-radius-md);
    background: var(--er-popover);
    color: var(--er-popover-foreground);
    font-size: 0.875rem;
    box-shadow: var(--er-shadow-md);
    overflow-y: auto;
    /* Open/close animation in plain CSS: browsers without @starting-style simply skip it. */
    transition:
      opacity var(--er-duration) var(--er-ease),
      transform var(--er-duration) var(--er-ease),
      display var(--er-duration) allow-discrete;
  }

  .er-combobox-content[data-state='closed'] {
    display: none;
    opacity: 0;
    transform: scale(0.96);
  }

  @starting-style {
    .er-combobox-content[data-state='open'] {
      opacity: 0;
      transform: scale(0.96);
    }
  }

  .er-combobox-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 0.375rem 0.5rem;
    border-radius: var(--er-radius-sm);
    line-height: 1.25rem;
    cursor: default;
    user-select: none;
  }

  .er-combobox-item[data-active] {
    background: var(--er-accent);
    color: var(--er-accent-foreground);
  }

  .er-combobox-item[data-disabled] {
    opacity: 0.5;
    pointer-events: none;
  }

  .er-combobox-item svg {
    flex-shrink: 0;
    width: 1rem;
    height: 1rem;
    visibility: hidden;
  }

  .er-combobox-item[aria-selected='true'] svg {
    visibility: visible;
  }

  .er-combobox-empty {
    padding: 0.75rem 0.5rem;
    color: var(--er-muted-foreground);
    text-align: center;
  }
}
</style>
