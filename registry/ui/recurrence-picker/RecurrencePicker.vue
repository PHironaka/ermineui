<script setup lang="ts">
import { computed, useId, watch } from 'vue'
import { DatePicker } from '../date-picker'
import { Label } from '../label'
import { NumberInput } from '../number-input'
import { RadioGroup, RadioGroupItem } from '../radio-group'
import { Select, SelectContent, SelectItem, SelectTrigger } from '../select'
import { ToggleGroup, ToggleGroupItem } from '../toggle-group'
import { defaultRecurrence, describeRecurrence, occurrences, toRRule, weekdayPosition, type Recurrence } from './recurrence'

const props = withDefaults(
  defineProps<{
    /** The first date, as 'YYYY-MM-DD'. The monthly and yearly choices are worked out from it. */
    start: string
    /** Submit the rule with a form under this name, as an RFC 5545 RRULE value. */
    name?: string
    /** Accessible name of the whole picker. */
    label?: string
    /** How many of the next dates to list under the rule. 0 hides the list. */
    preview?: number
    /** Language for weekday names and dates. The words around them are English. */
    locale?: string
    /** First weekday button: 0 for Sunday, 1 for Monday. */
    weekStartsOn?: number
    disabled?: boolean
  }>(),
  { label: 'Repeat', preview: 5, locale: 'en-US', weekStartsOn: 0 },
)

/** The rule. Starts as every week on the start date's weekday, with no end. */
const rule = defineModel<Recurrence>()
if (!rule.value) rule.value = defaultRecurrence(props.start)

const id = useId()
const current = computed(() => rule.value ?? defaultRecurrence(props.start))
function update(patch: Partial<Recurrence>) {
  rule.value = { ...current.value, ...patch }
}

const startWeekday = computed(() => new Date(`${props.start}T00:00:00Z`).getUTCDay())
// 4 January 2026 was a Sunday, so 4 + n is a date on weekday n.
const weekdayLabel = (value: number, style: 'long' | 'short') =>
  new Intl.DateTimeFormat(props.locale, { weekday: style, timeZone: 'UTC' }).format(new Date(Date.UTC(2026, 0, 4 + value)))
const weekdayOrder = computed(() => Array.from({ length: 7 }, (_, index) => (index + props.weekStartsOn) % 7))

const interval = computed({
  get: () => current.value.interval,
  set: (value: number | undefined) => update({ interval: Math.max(1, Math.min(99, Math.floor(value ?? 1))) }),
})
const frequency = computed({
  get: () => current.value.frequency,
  set: (value: string | undefined) => update({ frequency: (value as Recurrence['frequency']) ?? 'weekly' }),
})
// Weekly needs at least one day: unticking the last one is ignored.
const weekdays = computed({
  get: () => (current.value.weekdays.length ? current.value.weekdays : [startWeekday.value]).map(String),
  set: (value: string | string[] | undefined) => {
    const days = (Array.isArray(value) ? value : value ? [value] : []).map(Number)
    if (days.length) update({ weekdays: days })
  },
})
const monthlyBy = computed({
  get: () => current.value.monthlyBy,
  set: (value: string | undefined) => update({ monthlyBy: value === 'weekday' ? 'weekday' : 'day' }),
})

// The end fields keep what was typed in each while another choice is on, so switching back restores it.
const endType = computed({
  get: () => current.value.end.type,
  set: (value: string | undefined) => {
    if (value === 'on') update({ end: { type: 'on', date: endDate.value } })
    else if (value === 'after') update({ end: { type: 'after', count: endCount.value } })
    else update({ end: { type: 'never' } })
  },
})
let lastDate = ''
let lastCount = 10
const endDate = computed({
  get: () => (current.value.end.type === 'on' ? current.value.end.date : lastDate || addMonthsSimple(props.start, 3)),
  set: (value: string | undefined) => {
    if (!value) return
    lastDate = value
    update({ end: { type: 'on', date: value } })
  },
})
const endCount = computed({
  get: () => (current.value.end.type === 'after' ? current.value.end.count : lastCount),
  set: (value: number | undefined) => {
    if (value === undefined) return
    lastCount = Math.max(1, Math.min(999, Math.floor(value)))
    update({ end: { type: 'after', count: lastCount } })
  },
})
function addMonthsSimple(date: string, months: number) {
  const value = new Date(`${date}T00:00:00Z`)
  value.setUTCMonth(value.getUTCMonth() + months, Math.min(value.getUTCDate(), 28))
  return value.toISOString().slice(0, 10)
}

// An end date before the start would end the rule before it begins: it moves along with the start.
watch(
  () => props.start,
  (start) => {
    if (current.value.end.type === 'on' && current.value.end.date < start) update({ end: { type: 'on', date: start } })
  },
)

const ordinal = computed(() => ({ 1: 'first', 2: 'second', 3: 'third', 4: 'fourth', [-1]: 'last' })[weekdayPosition(props.start)])
const dayOfMonth = computed(() => Number(props.start.slice(8, 10)))
const unitLabel = (unit: string) => (interval.value === 1 ? unit : `${unit}s`)

const summary = computed(() => describeRecurrence(current.value, props.start, props.locale))
const nextDates = computed(() => (props.preview > 0 ? occurrences(current.value, props.start, props.preview) : []))
const longDate = (date: string) => new Intl.DateTimeFormat(props.locale, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`))
const rrule = computed(() => toRRule(current.value, props.start))

defineExpose({ rrule })
</script>

<template>
  <div class="er-recurrence-picker" role="group" :aria-label="label" :data-disabled="disabled || undefined">
    <div class="er-recurrence-picker-row">
      <span :id="`${id}-every`" class="er-recurrence-picker-label">Repeats every</span>
      <NumberInput
        v-model="interval"
        :min="1"
        :max="99"
        :disabled="disabled"
        :aria-labelledby="`${id}-every`"
        decrease-label="Fewer"
        increase-label="More"
      />
      <Select v-model="frequency" :disabled="disabled">
        <SelectTrigger class="er-recurrence-picker-unit" aria-label="Unit" />
        <SelectContent>
          <SelectItem value="daily">{{ unitLabel('day') }}</SelectItem>
          <SelectItem value="weekly">{{ unitLabel('week') }}</SelectItem>
          <SelectItem value="monthly">{{ unitLabel('month') }}</SelectItem>
          <SelectItem value="yearly">{{ unitLabel('year') }}</SelectItem>
        </SelectContent>
      </Select>
    </div>

    <div v-if="frequency === 'weekly'" class="er-recurrence-picker-row">
      <span :id="`${id}-on`" class="er-recurrence-picker-label">On</span>
      <ToggleGroup v-model="weekdays" type="multiple" size="sm" :disabled="disabled" :aria-labelledby="`${id}-on`">
        <ToggleGroupItem v-for="day in weekdayOrder" :key="day" :value="String(day)" :aria-label="weekdayLabel(day, 'long')">
          {{ weekdayLabel(day, 'short') }}
        </ToggleGroupItem>
      </ToggleGroup>
    </div>

    <RadioGroup v-if="frequency === 'monthly'" v-model="monthlyBy" :disabled="disabled" class="er-recurrence-picker-options" aria-label="Day of the month">
      <Label><RadioGroupItem value="day" /> On day {{ dayOfMonth }}</Label>
      <Label><RadioGroupItem value="weekday" /> On the {{ ordinal }} {{ weekdayLabel(startWeekday, 'long') }}</Label>
    </RadioGroup>

    <div class="er-recurrence-picker-ends">
      <span :id="`${id}-ends`" class="er-recurrence-picker-label">Ends</span>
      <RadioGroup v-model="endType" :disabled="disabled" class="er-recurrence-picker-options" :aria-labelledby="`${id}-ends`">
        <Label><RadioGroupItem value="never" /> Never</Label>
        <div class="er-recurrence-picker-row">
          <Label :id="`${id}-end-on`"><RadioGroupItem value="on" /> On</Label>
          <DatePicker
            :id="`${id}-end-date`"
            v-model="endDate"
            :min="start"
            :locale="locale"
            :week-starts-on="weekStartsOn"
            :disabled="disabled"
            :aria-labelledby="`${id}-end-on ${id}-end-date`"
          />
        </div>
        <div class="er-recurrence-picker-row">
          <Label :id="`${id}-end-after`"><RadioGroupItem value="after" /> After</Label>
          <NumberInput
            v-model="endCount"
                :min="1"
            :max="999"
            :disabled="disabled"
            :aria-labelledby="`${id}-end-after ${id}-times`"
            decrease-label="Fewer times"
            increase-label="More times"
          />
          <span :id="`${id}-times`" class="er-recurrence-picker-label">{{ endCount === 1 ? 'time' : 'times' }}</span>
        </div>
      </RadioGroup>
    </div>

    <div class="er-recurrence-picker-summary">
      <p class="er-recurrence-picker-sentence" aria-live="polite">{{ summary }}</p>
      <template v-if="nextDates.length">
        <p :id="`${id}-next`" class="er-recurrence-picker-next-label">Next {{ nextDates.length === 1 ? 'date' : 'dates' }}</p>
        <ul class="er-recurrence-picker-dates" :aria-labelledby="`${id}-next`">
          <li v-for="date in nextDates" :key="date">
            <time :datetime="date">{{ longDate(date) }}</time>
          </li>
        </ul>
      </template>
    </div>

    <input v-if="name" type="hidden" :name="name" :value="rrule" :disabled="disabled" />
  </div>
</template>

<style>
@layer components {
  .er-recurrence-picker {
    display: grid;
    gap: var(--er-space-4);
    min-width: 0;
  }

  .er-recurrence-picker-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--er-space-2) var(--er-space-3);
  }

  .er-recurrence-picker-label {
    font-size: 0.875rem;
    font-weight: var(--er-weight-medium);
  }

  /* The number field and date button fill their row by default; here they sit beside their words. */
  .er-recurrence-picker-row > .er-number-input {
    flex: none;
    width: calc(var(--er-space-unit) * 30);
  }

  .er-recurrence-picker-row > .er-date-picker {
    flex: 0 1 calc(var(--er-space-unit) * 48);
  }

  .er-recurrence-picker .er-recurrence-picker-unit {
    width: auto;
    min-width: calc(var(--er-space-unit) * 30);
  }

  .er-recurrence-picker-options {
    display: grid;
    gap: var(--er-space-3);
  }

  .er-recurrence-picker-ends {
    display: grid;
    gap: var(--er-space-3);
    min-width: 0;
  }

  .er-recurrence-picker-ends .er-label {
    min-width: calc(var(--er-space-unit) * 16);
  }

  .er-recurrence-picker-summary {
    display: grid;
    gap: var(--er-space-2);
    padding: var(--er-space-3) var(--er-space-4);
    border-radius: var(--er-radius-md);
    background: var(--er-muted);
  }

  .er-recurrence-picker-sentence {
    margin: 0;
    font-weight: var(--er-weight-medium);
  }

  .er-recurrence-picker-next-label {
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 0.8125rem;
  }

  .er-recurrence-picker-dates {
    display: flex;
    flex-wrap: wrap;
    gap: var(--er-space-1) var(--er-space-4);
    margin: 0;
    padding: 0;
    font-size: 0.875rem;
    font-variant-numeric: tabular-nums;
    list-style: none;
  }

  .er-recurrence-picker[data-disabled] {
    opacity: 0.6;
  }
}
</style>
