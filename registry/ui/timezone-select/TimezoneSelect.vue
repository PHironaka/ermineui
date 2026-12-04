<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { Combobox, ComboboxItem } from '../combobox'
import { formatOffset, localTimeZone, timeZoneList, type TimeZoneEntry } from './zones'

// Attributes such as id and aria-label go to the text field, so <Label for="..."> works.
defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    /** Submit the chosen IANA name with a form under this name. */
    name?: string
    placeholder?: string
    /** Only these zones, by IANA name. Leave out for every zone the browser knows. */
    zones?: readonly string[]
    /** Start on the visitor's own zone when nothing is chosen. */
    detect?: boolean
    /** Show the time it is now in each zone. */
    showTime?: boolean
    /** Language for the times shown. */
    locale?: string
    /** The moment offsets and times are worked out for. Leave out for now; pass one for a meeting's date, since daylight saving shifts offsets. */
    at?: Date
    disabled?: boolean
  }>(),
  { placeholder: 'Search time zones', showTime: true, locale: 'en-US' },
)

/** The chosen zone's IANA name, such as 'Europe/Paris'. */
const value = defineModel<string>()
const open = defineModel<boolean>('open', { default: false })

const now = ref(props.at ?? new Date())
// Times and offsets are worked out again each time the list opens, so a page left open stays right.
watch(open, (isOpen) => {
  if (isOpen && !props.at) now.value = new Date()
})
watch(
  () => props.at,
  (at) => {
    now.value = at ?? new Date()
  },
)

const local = ref<string>()
onMounted(() => {
  local.value = localTimeZone()
  if (props.detect && !value.value) value.value = local.value
})

const entries = computed(() => timeZoneList(now.value, props.zones))

const timeFormat = computed(() => (zone: string) => {
  try {
    return new Intl.DateTimeFormat(props.locale, { hour: 'numeric', minute: '2-digit', timeZone: zone }).format(now.value)
  } catch {
    return ''
  }
})
/** What is searched and what shows in the field once chosen: "America/New York (GMT-5)". */
const textOf = (entry: TimeZoneEntry) => `${entry.region ? `${entry.region}/` : ''}${entry.city} (${formatOffset(entry.offset)})`
const spoken = (entry: TimeZoneEntry) =>
  `${entry.city}${entry.region ? `, ${entry.region}` : ''}, ${formatOffset(entry.offset)}${props.showTime ? `, now ${timeFormat.value(entry.id)}` : ''}${entry.id === local.value ? ', your time zone' : ''}`
</script>

<template>
  <Combobox v-bind="$attrs" v-model="value" v-model:open="open" class="er-timezone-select" :name="name" :placeholder="placeholder" :disabled="disabled">
    <ComboboxItem v-for="entry in entries" :key="entry.id" :value="entry.id" :text-value="textOf(entry)" :aria-label="spoken(entry)">
      <span class="er-timezone-select-item">
        <span class="er-timezone-select-place">
          <span class="er-timezone-select-city">{{ entry.city }}</span>
          <span v-if="entry.region" class="er-timezone-select-region">{{ entry.region }}</span>
          <span v-if="entry.id === local" class="er-timezone-select-local">Yours</span>
        </span>
        <span class="er-timezone-select-offset">
          {{ formatOffset(entry.offset) }}<template v-if="showTime"> · {{ timeFormat(entry.id) }}</template>
        </span>
      </span>
    </ComboboxItem>
    <template #empty>No time zone matches.</template>
  </Combobox>
</template>

<style>
@layer components {
  .er-combobox-item > span:has(> .er-timezone-select-item) {
    flex: 1;
    min-width: 0;
  }

  .er-timezone-select-item {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--er-space-4);
    width: 100%;
  }

  .er-timezone-select-place {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 var(--er-space-2);
    min-width: 0;
  }

  .er-timezone-select-region,
  .er-timezone-select-offset {
    color: var(--er-muted-foreground);
    font-size: 0.8125rem;
  }

  .er-combobox-item[data-active] .er-timezone-select-region,
  .er-combobox-item[data-active] .er-timezone-select-offset {
    color: inherit;
  }

  .er-timezone-select-offset {
    flex: none;
    font-variant-numeric: tabular-nums;
  }

  .er-timezone-select-local {
    padding: 0 var(--er-space-2);
    border-radius: var(--er-radius-pill);
    background: var(--er-secondary);
    color: var(--er-secondary-foreground);
    font-size: 0.75rem;
    font-weight: var(--er-weight-medium);
  }
}
</style>
