<script setup lang="ts">
import { computed, nextTick, ref, useId } from 'vue'

const props = withDefaults(
  defineProps<{
    /** What the value is, e.g. "Project name". Names the text box and the button that opens it. */
    label: string
    /** Shown, dimmed, when there is no value. */
    placeholder?: string
    /** A text area instead of a one-line box. Enter starts a new line; Ctrl or ⌘ and Enter saves. */
    multiline?: boolean
    /**
     * Checks a new value before it is saved. Return a message to keep the box open with that
     * message under it, or nothing to save. May return a promise, for checking with a server.
     */
    validate?: (value: string) => string | undefined | void | Promise<string | undefined | void>
    /** Cut spaces from both ends before checking and saving. */
    trim?: boolean
    /** What leaving the box does: keep the new value (the default) or put back the old one. */
    blur?: 'save' | 'cancel'
    disabled?: boolean
  }>(),
  { placeholder: 'Empty', trim: true, blur: 'save' },
)

const emit = defineEmits<{
  /** A new value was checked and saved. */
  save: [value: string, previous: string]
  /** Editing ended without saving. */
  cancel: []
}>()

const value = defineModel<string>({ default: '' })

const uid = useId()
const editing = ref(false)
const draft = ref('')
const error = ref<string>()
const checking = ref(false)
const display = ref<HTMLButtonElement | null>(null)
const box = ref<HTMLInputElement | HTMLTextAreaElement | null>(null)

const empty = computed(() => !value.value)

async function start() {
  if (props.disabled) return
  draft.value = value.value
  error.value = undefined
  editing.value = true
  await nextTick()
  box.value?.focus()
  box.value?.select()
}

/** Ends editing; `refocus` puts focus back on the value, for when the keyboard closed the box. */
async function finish(refocus: boolean) {
  editing.value = false
  error.value = undefined
  if (!refocus) return
  await nextTick()
  display.value?.focus()
}

async function save(refocus: boolean) {
  if (checking.value) return
  const next = props.trim ? draft.value.trim() : draft.value
  if (next === value.value) {
    void finish(refocus)
    return
  }
  if (props.validate) {
    checking.value = true
    try {
      const problem = await props.validate(next)
      if (problem) {
        // The box stays open with the message. Focus is left where the reader put it.
        error.value = problem
        return
      }
    } finally {
      checking.value = false
    }
  }
  const previous = value.value
  value.value = next
  emit('save', next, previous)
  void finish(refocus)
}

function cancel(refocus: boolean) {
  emit('cancel')
  void finish(refocus)
}

function onKeydown(event: KeyboardEvent) {
  if (event.isComposing) return
  if (event.key === 'Escape') {
    event.preventDefault()
    // Escape here belongs to the box, not to a dialog the box may be in.
    event.stopPropagation()
    cancel(true)
  } else if (event.key === 'Enter' && (!props.multiline || event.metaKey || event.ctrlKey)) {
    event.preventDefault()
    void save(true)
  }
}

function onBlur() {
  if (!editing.value || checking.value) return
  if (props.blur === 'cancel') cancel(false)
  else void save(false)
}

defineExpose({ edit: start })
</script>

<template>
  <div class="er-inline-edit" :data-state="editing ? 'editing' : 'idle'" :data-multiline="multiline ? '' : undefined">
    <template v-if="editing">
      <textarea
        v-if="multiline"
        ref="box"
        v-model="draft"
        class="er-inline-edit-box"
        :aria-label="label"
        :aria-invalid="error ? 'true' : undefined"
        :aria-describedby="error ? `${uid}-error` : `${uid}-help`"
        :aria-busy="checking || undefined"
        @keydown="onKeydown"
        @blur="onBlur"
        rows="3"
      />
      <input
        v-else
        ref="box"
        v-model="draft"
        class="er-inline-edit-box"
        :aria-label="label"
        :aria-invalid="error ? 'true' : undefined"
        :aria-describedby="error ? `${uid}-error` : `${uid}-help`"
        :aria-busy="checking || undefined"
        @keydown="onKeydown"
        @blur="onBlur"
        type="text"
      />
      <p v-if="error" :id="`${uid}-error`" class="er-inline-edit-error" role="alert">{{ error }}</p>
      <p :id="`${uid}-help`" class="er-inline-edit-sr">{{ multiline ? 'Control or Command and Enter to save' : 'Enter to save' }}, Escape to cancel.</p>
    </template>
    <button v-else ref="display" type="button" class="er-inline-edit-display" :disabled="disabled" :data-empty="empty ? '' : undefined" @click="start">
      <span class="er-inline-edit-sr">Edit {{ label }}: </span>
      <span class="er-inline-edit-value">{{ empty ? placeholder : value }}</span>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M4 20l1-4L16 5l3 3L8 19l-4 1ZM14 7l3 3" />
      </svg>
    </button>
  </div>
</template>

<style>
@layer components {
  /* The hover background and the edit box reach 0.375rem past the text on each side. That reach is
     taken back here, on the outside, so the text lines up with what's around it and the component still
     measures exactly the text's width. Taken back on the button instead, it would come off the width the
     text is given, and a value with a space in it would wrap before its last word. */
  .er-inline-edit {
    position: relative;
    display: inline-flex;
    flex-direction: column;
    gap: 0.25rem;
    max-width: calc(100% + 0.75rem);
    margin-inline: -0.375rem;
    font: inherit;
  }

  .er-inline-edit[data-multiline] {
    display: flex;
  }

  .er-inline-edit-display {
    display: inline-flex;
    align-items: baseline;
    gap: 0.375rem;
    max-width: 100%;
    margin-block: -0.25rem;
    padding: 0.25rem 0.375rem;
    border: 0;
    border-radius: var(--er-radius-sm);
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: text;
    transition: background-color var(--er-duration);
  }

  .er-inline-edit-value {
    min-width: 0;
    overflow-wrap: anywhere;
    white-space: pre-wrap;
  }

  .er-inline-edit-display[data-empty] .er-inline-edit-value {
    color: var(--er-muted-foreground);
    font-style: italic;
  }

  .er-inline-edit-display svg {
    flex-shrink: 0;
    align-self: center;
    width: 0.875em;
    height: 0.875em;
    color: var(--er-muted-foreground);
    opacity: 0;
    transition: opacity var(--er-duration);
  }

  .er-inline-edit-display:hover {
    background: var(--er-muted);
  }

  .er-inline-edit-display:hover svg,
  .er-inline-edit-display:focus-visible svg {
    opacity: 1;
  }

  .er-inline-edit-display:focus-visible {
    outline: 2px solid var(--er-ring);
    outline-offset: 0;
  }

  .er-inline-edit-display:disabled {
    cursor: default;
  }

  .er-inline-edit-display:disabled:hover {
    background: transparent;
  }

  .er-inline-edit-box {
    width: 100%;
    min-width: 8rem;
    margin: -0.3125rem -0.0625rem;
    padding: 0.25rem 0.375rem;
    border: 1px solid var(--er-ring);
    border-radius: var(--er-radius-sm);
    background: var(--er-input-background);
    color: var(--er-foreground);
    font: inherit;
    outline: 2px solid color-mix(in oklab, var(--er-ring) 45%, transparent);
    outline-offset: 0;
  }

  textarea.er-inline-edit-box {
    resize: vertical;
  }

  .er-inline-edit-box[aria-invalid='true'] {
    border-color: var(--er-destructive);
    outline-color: color-mix(in oklab, var(--er-destructive) 35%, transparent);
  }

  .er-inline-edit-error {
    margin: 0.3125rem 0.375rem 0;
    color: var(--er-destructive);
    font-size: 0.8125rem;
  }

  .er-inline-edit-sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
}
</style>
