<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from 'vue'
import { useFloating } from '../../lib/floating'
import { useLayer } from '../../lib/layer'
import { Portal } from '../../lib/primitive'
import { caretPosition } from './caret'
import { matchMentions } from './match'
import type { MentionItem } from './types'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    /** People, tags or anything else to suggest, filtered as the reader types. Leave out when using `suggest`. */
    items?: MentionItem[]
    /**
     * Gives the suggestions for what has been typed after a trigger, for searching a server.
     * May return a promise; an answer that arrives after a newer one has started is ignored.
     */
    suggest?: (query: string, trigger: string) => MentionItem[] | Promise<MentionItem[]>
    /** The characters that start a mention. With more than one, `suggest` is told which was typed. */
    triggers?: string[]
    /** What goes into the text for a chosen item. Default: the trigger and the label, e.g. "@Ada Lovelace". */
    format?: (item: MentionItem, trigger: string) => string
    /** The most suggestions shown at once. */
    limit?: number
    placeholder?: string
    rows?: number
    disabled?: boolean
    /** Submit the text with a form under this name. */
    name?: string
  }>(),
  { triggers: () => ['@'], limit: 8, rows: 3 },
)

const emit = defineEmits<{
  /** An item was chosen from the suggestions and put into the text. */
  mention: [detail: { item: MentionItem; trigger: string }]
}>()

defineSlots<{
  /** Replaces how a suggestion is shown. */
  item?: (props: { item: MentionItem; active: boolean }) => unknown
  /** Shown when nothing matches. */
  empty?: (props: { query: string }) => unknown
}>()

const text = defineModel<string>({ default: '' })

const uid = useId()
const field = ref<HTMLTextAreaElement | null>(null)
const marker = ref<HTMLElement | null>(null)
const list = ref<HTMLElement | null>(null)

/** The mention being typed: which trigger, where it starts in the text, and what follows it so far. */
const typing = ref<{ trigger: string; start: number; query: string }>()
const results = ref<MentionItem[]>([])
const active = ref(0)
const loading = ref(false)
const open = computed(() => !!typing.value && (results.value.length > 0 || !loading.value))

const escaped = computed(() => props.triggers.map((trigger) => trigger.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'))

/** Looks back from the caret for a trigger at the start of a word, with no space typed since. */
function detect() {
  const el = field.value
  if (!el || el.selectionStart !== el.selectionEnd) return close()
  const before = el.value.slice(0, el.selectionStart)
  const match = new RegExp(`(?:^|\\s)(${escaped.value})([^\\s]*)$`, 'u').exec(before)
  if (!match || props.triggers.some((trigger) => match[2]!.includes(trigger))) return close()
  const start = el.selectionStart - match[2]!.length - match[1]!.length
  if (typing.value?.start !== start || typing.value.query !== match[2]) {
    typing.value = { trigger: match[1]!, start, query: match[2]! }
    void search()
    place()
  }
}

let request = 0
async function search() {
  const current = typing.value
  if (!current) return
  const token = ++request
  active.value = 0
  if (!props.suggest) {
    results.value = matchMentions(props.items ?? [], current.query).slice(0, props.limit)
    return
  }
  loading.value = true
  try {
    const found = await props.suggest(current.query, current.trigger)
    if (token === request) results.value = found.slice(0, props.limit)
  } finally {
    if (token === request) loading.value = false
  }
}

watch(
  () => props.items,
  () => typing.value && search(),
)

/** Puts the invisible anchor where the trigger was typed, so the list opens beside it. */
function place() {
  const el = field.value
  const anchor = marker.value
  if (!el || !anchor || !typing.value) return
  const caret = caretPosition(el, typing.value.start)
  anchor.style.left = `${el.offsetLeft + caret.left}px`
  anchor.style.top = `${el.offsetTop + caret.top}px`
  anchor.style.height = `${caret.height}px`
  void nextTick(update)
}

function close() {
  typing.value = undefined
  results.value = []
  loading.value = false
  request++
}

async function choose(item: MentionItem) {
  const el = field.value
  const current = typing.value
  if (!el || !current) return
  const caret = el.selectionStart
  const inserted = (props.format ?? ((chosen, trigger) => `${trigger}${chosen.label}`))(item, current.trigger)
  // A space after the mention, unless one is already there.
  const after = text.value.slice(caret)
  const spacer = /^\s/.test(after) ? '' : ' '
  text.value = text.value.slice(0, current.start) + inserted + spacer + after
  close()
  emit('mention', { item, trigger: current.trigger })
  await nextTick()
  const end = current.start + inserted.length + 1
  el.focus()
  el.setSelectionRange(end, end)
}

function onKeydown(event: KeyboardEvent) {
  if (!open.value || event.isComposing) return
  const count = results.value.length
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    if (!count) return
    event.preventDefault()
    active.value = (active.value + (event.key === 'ArrowDown' ? 1 : count - 1)) % count
    list.value?.querySelector(`#${CSS.escape(`${uid}-${active.value}`)}`)?.scrollIntoView({ block: 'nearest' })
  } else if ((event.key === 'Enter' || event.key === 'Tab') && count && !event.shiftKey) {
    event.preventDefault()
    void choose(results.value[active.value]!)
  }
}

const status = computed(() => {
  if (!typing.value) return ''
  if (loading.value && !results.value.length) return 'Searching…'
  const count = results.value.length
  return count ? `${count} ${count === 1 ? 'suggestion' : 'suggestions'}. Up and down arrows to choose, Enter to insert.` : 'No matches.'
})

const { update } = useFloating(marker, list, open, { side: 'bottom', align: 'start', sideOffset: 4 })
useLayer(list, open, {
  ignore: () => [field.value],
  onDismiss: close,
  initialFocus: () => false,
  restoreFocus: false,
})
</script>

<template>
  <div class="er-mention">
    <!-- A text area keeps its own textbox role (ARIA does not allow "combobox" on one); the status line says when suggestions open. -->
    <textarea
      v-bind="$attrs"
      ref="field"
      v-model="text"
      class="er-mention-field"
      aria-autocomplete="list"
      :aria-controls="open ? `${uid}-list` : undefined"
      :aria-activedescendant="open && results.length ? `${uid}-${active}` : undefined"
      :name="name"
      :rows="rows"
      :placeholder="placeholder"
      :disabled="disabled"
      @input="detect"
      @click="detect"
      @keyup="['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes($event.key) && detect()"
      @keydown="onKeydown"
      @blur="close"
      @scroll="place"
    />
    <span ref="marker" class="er-mention-marker" aria-hidden="true" />
    <span class="er-mention-status" role="status">{{ status }}</span>
  </div>

  <Portal>
    <!-- Pressing a suggestion must not take focus from the text. -->
    <div :id="`${uid}-list`" ref="list" role="listbox" aria-label="Suggestions" class="er-floating er-mention-list" :data-state="open ? 'open' : 'closed'" @mousedown.prevent>
      <div
        v-for="(item, index) in results"
        :id="`${uid}-${index}`"
        :key="item.id"
        role="option"
        class="er-mention-option"
        :aria-selected="index === active"
        :data-active="index === active ? '' : undefined"
        @click="choose(item)"
        @pointermove="active = index"
      >
        <slot name="item" :item="item" :active="index === active">
          <span class="er-mention-label">{{ item.label }}</span>
          <span v-if="item.description" class="er-mention-description">{{ item.description }}</span>
        </slot>
      </div>
      <div v-if="!results.length" class="er-mention-empty">
        <slot name="empty" :query="typing?.query ?? ''">No matches.</slot>
      </div>
    </div>
  </Portal>
</template>

<style>
@layer components {
  .er-mention {
    position: relative;
    width: 100%;
  }

  .er-mention-field {
    display: block;
    width: 100%;
    min-height: 4.5rem;
    padding: 0.5rem 0.75rem;
    border: 1px solid var(--er-input);
    border-radius: var(--er-radius-md);
    background: var(--er-input-background);
    color: var(--er-foreground);
    font-family: inherit;
    /* 16px stops iOS from zooming the page when the field is focused. */
    font-size: 1rem;
    line-height: 1.5;
    box-shadow: var(--er-shadow-xs);
    resize: vertical;
    transition:
      border-color var(--er-duration),
      outline-color var(--er-duration);
  }

  @media (min-width: 48rem) {
    .er-mention-field {
      font-size: 0.875rem;
    }
  }

  .er-mention-field::placeholder {
    color: var(--er-muted-foreground);
  }

  .er-mention-field:focus-visible {
    border-color: var(--er-ring);
    outline: 2px solid color-mix(in oklab, var(--er-ring) 45%, transparent);
    outline-offset: 0;
  }

  .er-mention-field:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .er-mention-field[aria-invalid='true'] {
    border-color: var(--er-destructive);
  }

  /* An invisible point at the trigger character, for the list to open from. */
  .er-mention-marker {
    position: absolute;
    width: 1px;
    pointer-events: none;
  }

  .er-mention-status {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .er-mention-list {
    min-width: 12rem;
    max-width: min(20rem, calc(100vw - 1rem));
    max-height: min(16rem, var(--er-available-size, 16rem));
    padding: 0.25rem;
    border: 1px solid var(--er-border);
    border-radius: var(--er-radius-md);
    background: var(--er-popover);
    color: var(--er-popover-foreground);
    font-size: 0.875rem;
    box-shadow: var(--er-shadow-md);
    overflow-y: auto;
    transition:
      opacity var(--er-duration) var(--er-ease),
      transform var(--er-duration) var(--er-ease),
      display var(--er-duration) allow-discrete;
  }

  .er-mention-list[data-state='closed'] {
    display: none;
    opacity: 0;
    transform: scale(0.96);
  }

  @starting-style {
    .er-mention-list[data-state='open'] {
      opacity: 0;
      transform: scale(0.96);
    }
  }

  .er-mention-option {
    display: flex;
    flex-direction: column;
    padding: 0.375rem 0.5rem;
    border-radius: var(--er-radius-sm);
    line-height: 1.25rem;
    cursor: default;
    user-select: none;
  }

  .er-mention-option[data-active] {
    background: var(--er-accent);
    color: var(--er-accent-foreground);
  }

  .er-mention-description {
    color: var(--er-muted-foreground);
    font-size: 0.75rem;
  }

  .er-mention-empty {
    padding: 0.75rem 0.5rem;
    color: var(--er-muted-foreground);
    text-align: center;
  }
}
</style>
