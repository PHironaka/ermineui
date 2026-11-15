<script setup lang="ts">
import { computed, ref, useAttrs, useId, watch } from 'vue'
import { useFloating, type Align, type Side } from '../../lib/floating'
import { useLayer } from '../../lib/layer'
import { Portal } from '../../lib/primitive'
import { Calendar, formatDate, parseTypedDate } from '../calendar'

// Attributes such as id and aria-invalid go to the button (the text field, with `editable`), so <Label for="..."> works.
defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    /** Submit the value with a form under this name, as 'YYYY-MM-DD'. */
    name?: string
    disabled?: boolean
    /** Shown while no date is chosen. */
    placeholder?: string
    /** Earliest date that can be chosen, as 'YYYY-MM-DD'. */
    min?: string
    /** Latest date that can be chosen, as 'YYYY-MM-DD'. */
    max?: string
    /** Return true for dates that cannot be chosen, such as weekends. */
    isDateDisabled?: (date: string) => boolean
    /** Language for the button text and the calendar. Fixed by default so server and browser render the same text. */
    locale?: string
    /** First column of the calendar: 0 for Sunday, 1 for Monday, and so on. */
    weekStartsOn?: number
    /** How the chosen date is written on the button. */
    format?: Intl.DateTimeFormatOptions
    side?: Side
    align?: Align
    /** Gap between button and calendar, in px. */
    sideOffset?: number
    /**
     * Type the date as well as pick it. The text is read when the field loses focus or on Enter,
     * in the locale's own order or with a month name ('3/5/2026', 'Mar 5'), and checked against
     * `min`, `max` and `isDateDisabled`; anything else keeps the old date and shows a message.
     */
    editable?: boolean
  }>(),
  {
    placeholder: 'Pick a date',
    locale: 'en-US',
    weekStartsOn: 0,
    format: () => ({ dateStyle: 'medium' }),
    side: 'bottom',
    align: 'start',
    sideOffset: 4,
  },
)

/** The chosen date as 'YYYY-MM-DD'. */
const value = defineModel<string>()
const open = defineModel<boolean>('open', { default: false })

const anchor = ref<HTMLElement | null>(null)
const content = ref<HTMLElement | null>(null)
const contentId = useId()
const valueId = useId()
// A label pointing at this button becomes its whole name, which would leave the chosen date unspoken.
// Describing the button by its own text makes screen readers say the label first and the date after it.
const attrs = useAttrs()
const describedBy = computed(() => [attrs['aria-describedby'], valueId].filter(Boolean).join(' '))

const label = computed(() => formatDate(value.value, props.locale, props.format))

// Typed entry
const draft = ref('')
const editing = ref(false)
const problem = ref<'format' | 'unavailable'>()
const errorId = useId()
const example = computed(() =>
  formatDate(`${new Date().getFullYear()}-03-05`, props.locale, {
    dateStyle: 'medium',
  }),
)
const message = computed(() =>
  problem.value === 'format'
    ? `Enter a date such as ${example.value}.`
    : problem.value === 'unavailable'
      ? 'That date cannot be chosen.'
      : '',
)
const fieldDescribedBy = computed(
  () => [attrs['aria-describedby'], problem.value ? errorId : undefined].filter(Boolean).join(' ') || undefined,
)

watch(
  label,
  (text) => {
    if (editing.value) return
    draft.value = text
    problem.value = undefined
  },
  { immediate: true },
)

function available(date: string) {
  return !(props.min && date < props.min) && !(props.max && date > props.max) && !props.isDateDisabled?.(date)
}

/** Reads what was typed. A date that cannot be read or chosen leaves the value as it was. */
function commit() {
  editing.value = false
  const text = draft.value.trim()
  if (!text) {
    value.value = undefined
    problem.value = undefined
    draft.value = ''
    return
  }
  const date = parseTypedDate(text, props.locale)
  if (!date) problem.value = 'format'
  else if (!available(date)) problem.value = 'unavailable'
  else {
    problem.value = undefined
    value.value = date
    // The same date typed another way still shows in the usual form.
    draft.value = formatDate(date, props.locale, props.format)
  }
}

function onFieldInput(event: Event) {
  draft.value = (event.target as HTMLInputElement).value
  editing.value = true
}

function onFieldKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' && editing.value) {
    // Read the date before the form is sent, rather than sending the old one.
    event.preventDefault()
    commit()
  } else if (event.key === 'Escape' && editing.value) {
    event.preventDefault()
    editing.value = false
    draft.value = label.value
    problem.value = undefined
  } else if (event.key === 'ArrowDown' && event.altKey) {
    event.preventDefault()
    setOpen(true)
  }
}

function setOpen(next: boolean) {
  open.value = next && !props.disabled
}

function onKeydown(event: KeyboardEvent) {
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
  event.preventDefault()
  setOpen(true)
}

useFloating(anchor, content, open, props)
useLayer(content, open, {
  loopFocus: true,
  ignore: () => [anchor.value],
  onDismiss: () => setOpen(false),
  // Start on the chosen day (or today), not on the "previous month" button.
  initialFocus: () => content.value?.querySelector<HTMLElement>('.er-calendar-day[tabindex="0"]'),
})
</script>

<template>
  <div v-if="editable" ref="anchor" class="er-date-picker" data-editable :data-disabled="disabled || undefined">
    <input
      v-bind="$attrs"
      type="text"
      class="er-date-picker-input"
      autocomplete="off"
      :placeholder="placeholder"
      :disabled="disabled"
      :value="draft"
      :aria-invalid="problem ? 'true' : ($attrs['aria-invalid'] as 'true' | 'false' | undefined)"
      :aria-describedby="fieldDescribedBy"
      @input="onFieldInput"
      @keydown="onFieldKeydown"
      @blur="editing && commit()"
    />
    <button
      type="button"
      class="er-date-picker-trigger"
      aria-label="Choose date from calendar"
      aria-haspopup="dialog"
      :aria-expanded="open"
      :aria-controls="open ? contentId : undefined"
      :disabled="disabled"
      @click="setOpen(!open)"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <rect x="3" y="4" width="18" height="18" rx="2" />
        <path d="M16 2v4M8 2v4M3 10h18" />
      </svg>
    </button>
  </div>
  <!-- Always there with `editable`, and empty until needed, so the message is read out when it appears. -->
  <p v-if="editable" :id="errorId" class="er-date-picker-error" aria-live="polite">
    {{ message }}
  </p>

  <button
    v-if="!editable"
    ref="anchor"
    v-bind="$attrs"
    type="button"
    class="er-date-picker"
    aria-haspopup="dialog"
    :aria-expanded="open"
    :aria-controls="open ? contentId : undefined"
    :aria-describedby="describedBy"
    :disabled="disabled"
    :data-state="open ? 'open' : 'closed'"
    :data-placeholder="label ? undefined : ''"
    @click="setOpen(!open)"
    @keydown="onKeydown"
  >
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
    <span :id="valueId" class="er-date-picker-value">
      <slot :value="value" :label="label">{{ label || placeholder }}</slot>
    </span>
  </button>

  <Portal>
    <Transition name="er-pop">
      <div
        v-if="open"
        :id="contentId"
        ref="content"
        role="dialog"
        aria-label="Choose a date"
        tabindex="-1"
        class="er-floating er-date-picker-content"
      >
        <Calendar
          v-model="value"
          :min="min"
          :max="max"
          :is-date-disabled="isDateDisabled"
          :locale="locale"
          :week-starts-on="weekStartsOn"
          @select="setOpen(false)"
        />
      </div>
    </Transition>
  </Portal>

  <input v-if="name" type="hidden" :name="name" :value="value ?? ''" :disabled="disabled" />
</template>

<style>
@layer components {
  .er-date-picker {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    width: 100%;
    height: var(--er-control-md);
    padding: 0 0.75rem;
    border: 1px solid var(--er-input);
    border-radius: var(--er-radius-control);
    background: var(--er-input-background);
    color: var(--er-foreground);
    font-family: inherit;
    font-size: 0.875rem;
    line-height: 1.25rem;
    text-align: left;
    box-shadow: var(--er-shadow-xs);
    cursor: pointer;
    transition:
      border-color var(--er-duration),
      outline-color var(--er-duration);
  }

  .er-date-picker:focus-visible {
    border-color: var(--er-ring);
    outline: 2px solid color-mix(in oklab, var(--er-ring) 45%, transparent);
    outline-offset: 0;
  }

  .er-date-picker:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .er-date-picker[aria-invalid='true'] {
    border-color: var(--er-destructive);
  }

  .er-date-picker[data-placeholder] .er-date-picker-value {
    color: var(--er-muted-foreground);
  }

  .er-date-picker-value {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .er-date-picker svg {
    flex-shrink: 0;
    width: 1rem;
    height: 1rem;
    color: var(--er-muted-foreground);
  }

  /* Editable: the box holds a text field and a calendar button. */
  .er-date-picker[data-editable] {
    gap: 0;
    padding: 0;
    cursor: text;
  }

  .er-date-picker[data-editable]:focus-within {
    border-color: var(--er-ring);
    outline: 2px solid color-mix(in oklab, var(--er-ring) 45%, transparent);
  }

  .er-date-picker[data-editable]:has(> [aria-invalid='true']) {
    border-color: var(--er-destructive);
  }

  .er-date-picker[data-editable][data-disabled] {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .er-date-picker-input {
    flex: 1;
    min-width: 0;
    height: 100%;
    padding: 0 0.75rem;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    /* 16px stops iOS from zooming the page when the field is focused. */
    font-size: 1rem;
    outline: none;
  }

  @media (min-width: 48rem) {
    .er-date-picker-input {
      font-size: 0.875rem;
    }
  }

  .er-date-picker-input::placeholder {
    color: var(--er-muted-foreground);
  }

  .er-date-picker-trigger {
    display: inline-grid;
    flex-shrink: 0;
    place-items: center;
    width: calc(var(--er-control-md) - 0.5rem);
    height: calc(var(--er-control-md) - 0.5rem);
    margin-right: 0.1875rem;
    padding: 0;
    border: 0;
    border-radius: var(--er-radius-sm);
    background: transparent;
    color: var(--er-muted-foreground);
    cursor: pointer;
  }

  .er-date-picker-trigger:hover {
    background: var(--er-muted);
    color: var(--er-foreground);
  }

  .er-date-picker-trigger:focus-visible {
    outline: 2px solid var(--er-ring);
    outline-offset: 0;
  }

  .er-date-picker-error {
    margin: 0;
    color: var(--er-destructive);
    font-size: 0.8125rem;
  }

  .er-date-picker-content {
    padding: 0.75rem;
    border: 1px solid var(--er-border);
    border-radius: var(--er-radius-md);
    background: var(--er-popover);
    color: var(--er-popover-foreground);
    box-shadow: var(--er-shadow-md);
  }
}
</style>
