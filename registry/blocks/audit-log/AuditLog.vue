<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { Avatar } from '../../ui/avatar'
import { Badge } from '../../ui/badge'
import { Button } from '../../ui/button'
import { DateRangePicker } from '../../ui/date-range-picker'
import { DescriptionItem, DescriptionList } from '../../ui/description-list'
import { FilterBar, type FilterBarFacet, type FilterBarValue } from '../../ui/filter-bar'
import { SearchInput } from '../../ui/input-group'
import { JsonViewer } from '../../ui/json-viewer'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '../../ui/sheet'
import { VirtualList } from '../../ui/virtual-list'
import { auditCsv, dayOf, withDayHeadings, type AuditEvent } from './audit'
import { sampleAuditEvents } from './sample-data'

const props = withDefaults(
  defineProps<{
    title?: string
    description?: string
    events?: AuditEvent[]
    /** Height of the list, which scrolls inside it; only the rows in view are drawn. */
    height?: string
    /** Time zone for days and times. Fixed by default, so server and browser agree; pass the reader's own if you know it. */
    timeZone?: string
    locale?: string
    /** Offer a CSV download of the events that pass the filters. */
    exportable?: boolean
    titleAs?: 'h1' | 'h2' | 'h3'
  }>(),
  {
    title: 'Audit log',
    description: 'Everything that changed in this team: who did it, when, and from where.',
    events: () => sampleAuditEvents,
    height: '30rem',
    timeZone: 'UTC',
    locale: 'en-US',
    exportable: true,
    titleAs: 'h2',
  },
)

const emit = defineEmits<{
  /** The CSV was downloaded, with the events in it. */
  export: [events: AuditEvent[]]
}>()

const id = useId()
const search = ref('')
const filters = ref<FilterBarValue>({})
const range = ref<{ start: string; end: string }>()

const facets = computed<FilterBarFacet[]>(() => {
  const count = (key: (event: AuditEvent) => string) => {
    const counts = new Map<string, number>()
    for (const event of props.events) counts.set(key(event), (counts.get(key(event)) ?? 0) + 1)
    return [...counts].sort((a, b) => a[0].localeCompare(b[0])).map(([value, total]) => ({ value, count: total }))
  }
  return [
    { key: 'category', label: 'Area', options: count((event) => event.category) },
    { key: 'actor', label: 'Who', options: count((event) => event.actor.name) },
    {
      key: 'severity',
      label: 'Level',
      options: [
        { value: 'info', label: 'Routine' },
        { value: 'warning', label: 'Worth a look' },
        { value: 'critical', label: 'Critical' },
      ],
    },
  ]
})

const filtered = computed(() => {
  const query = search.value.trim().toLowerCase()
  const pick = (key: string) => filters.value[key] ?? []
  return props.events.filter((event) => {
    if (pick('category').length && !pick('category').includes(event.category)) return false
    if (pick('actor').length && !pick('actor').includes(event.actor.name)) return false
    if (pick('severity').length && !pick('severity').includes(event.severity ?? 'info')) return false
    if (range.value) {
      const day = dayOf(event.at, props.timeZone)
      if (day < range.value.start || day > range.value.end) return false
    }
    return !query || `${event.actor.name} ${event.summary} ${event.action} ${event.target?.name ?? ''} ${event.ip ?? ''}`.toLowerCase().includes(query)
  })
})
const rows = computed(() => withDayHeadings(filtered.value, props.timeZone))
const status = computed(() =>
  filtered.value.length === props.events.length ? `${props.events.length} events` : `${filtered.value.length} of ${props.events.length} events`,
)

const dayLabel = (day: string) => new Intl.DateTimeFormat(props.locale, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`))
const time = (at: string) => new Intl.DateTimeFormat(props.locale, { hour: 'numeric', minute: '2-digit', timeZone: props.timeZone }).format(new Date(at))
const fullTime = (at: string) => new Intl.DateTimeFormat(props.locale, { dateStyle: 'full', timeStyle: 'long', timeZone: props.timeZone }).format(new Date(at))
const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
const kindLabel = { user: 'Person', 'api-key': 'API key', system: 'System' }

// Details
const open = ref(false)
const selected = ref<AuditEvent>()
function show(event: AuditEvent) {
  selected.value = event
  open.value = true
}
const raw = computed(() => (selected.value ? { ...selected.value } : {}))
const cellText = (value: unknown) => (value === undefined || value === null || value === '' ? '—' : typeof value === 'object' ? JSON.stringify(value) : String(value))

function download() {
  const events = [...filtered.value].sort((a, b) => b.at.localeCompare(a.at))
  const blob = new Blob([auditCsv(events)], { type: 'text/csv;charset=utf-8' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `audit-log-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  emit('export', events)
}
</script>

<template>
  <section class="er-audit-log" :aria-labelledby="`${id}-title`">
    <header class="er-audit-log-head">
      <div>
        <component :is="titleAs" :id="`${id}-title`" class="er-audit-log-title">{{ title }}</component>
        <p v-if="description" class="er-audit-log-description">{{ description }}</p>
      </div>
      <Button v-if="exportable" variant="outline" :disabled="!filtered.length" @click="download">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v12M6 10l6 6 6-6M5 20h14" /></svg>
        Export CSV
      </Button>
    </header>

    <FilterBar v-model="filters" :facets="facets" label="Filter events">
      <SearchInput v-model="search" aria-label="Search events" placeholder="Search events" />
      <DateRangePicker v-model="range" :locale="locale" placeholder="Any date" aria-label="Dates" />
      <Button v-if="range" variant="ghost" size="sm" @click="range = undefined">Any date</Button>
    </FilterBar>
    <p class="er-audit-log-status" role="status">{{ status }}</p>

    <VirtualList v-if="rows.length" class="er-audit-log-list" :items="rows" :item-height="56" label="Events, newest first" :style="{ height }">
      <template #default="{ item }">
        <p v-if="'day' in item" class="er-audit-log-day">{{ dayLabel(item.day) }}</p>
        <button v-else type="button" class="er-audit-log-row" :data-severity="item.event.severity ?? 'info'" @click="show(item.event)">
          <Avatar :src="item.event.actor.avatar" size="sm" class="er-audit-log-avatar" :data-kind="item.event.actor.kind ?? 'user'">
            <svg v-if="item.event.actor.kind === 'api-key'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="er-audit-log-key"><circle cx="8" cy="15" r="4" /><path d="m11 12 9-9M17 6l3 3M15 8l2 2" /></svg>
            <template v-else>{{ initials(item.event.actor.name) }}</template>
          </Avatar>
          <span class="er-audit-log-text">
            <span class="er-audit-log-summary"><strong>{{ item.event.actor.name }}</strong> {{ item.event.summary }}</span>
            <span class="er-audit-log-meta">
              <time :datetime="item.event.at">{{ time(item.event.at) }}</time>
              <span aria-hidden="true">·</span>
              <span>{{ item.event.category }}</span>
              <template v-if="item.event.ip"><span aria-hidden="true">·</span><span class="er-audit-log-ip">{{ item.event.ip }}</span></template>
            </span>
          </span>
          <Badge v-if="item.event.severity === 'critical'" variant="destructive">Critical</Badge>
          <Badge v-else-if="item.event.severity === 'warning'" variant="outline">Worth a look</Badge>
        </button>
      </template>
    </VirtualList>
    <div v-else class="er-audit-log-empty">
      <p>No events match these filters.</p>
      <Button variant="outline" @click="(filters = {}), (search = ''), (range = undefined)">Clear filters</Button>
    </div>

    <Sheet v-model:open="open">
      <SheetContent side="right" class="er-audit-log-details">
        <template v-if="selected">
          <SheetHeader>
            <SheetTitle>{{ selected.actor.name }} {{ selected.summary }}</SheetTitle>
            <SheetDescription>{{ fullTime(selected.at) }}</SheetDescription>
          </SheetHeader>
          <div class="er-audit-log-sheet-body">
            <DescriptionList>
              <DescriptionItem label="Who">
                {{ selected.actor.name }}<template v-if="selected.actor.email"> ({{ selected.actor.email }})</template> · {{ kindLabel[selected.actor.kind ?? 'user'] }}
              </DescriptionItem>
              <DescriptionItem label="Action"><code>{{ selected.action }}</code></DescriptionItem>
              <DescriptionItem v-if="selected.target" label="On">{{ selected.target.type }}: {{ selected.target.name }}</DescriptionItem>
              <DescriptionItem label="From">{{ selected.ip ?? '—' }}<template v-if="selected.location"> · {{ selected.location }}</template></DescriptionItem>
              <DescriptionItem v-if="selected.userAgent" label="Using">{{ selected.userAgent }}</DescriptionItem>
              <DescriptionItem label="Event id"><code>{{ selected.id }}</code></DescriptionItem>
            </DescriptionList>

            <template v-if="selected.changes && Object.keys(selected.changes).length">
              <p class="er-audit-log-label">What changed</p>
              <table class="er-audit-log-changes">
                <thead>
                  <tr>
                    <th scope="col">Field</th>
                    <th scope="col">Before</th>
                    <th scope="col">After</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(pair, field) in selected.changes" :key="field">
                    <th scope="row"><code>{{ field }}</code></th>
                    <td><del>{{ cellText(pair[0]) }}</del></td>
                    <td><ins>{{ cellText(pair[1]) }}</ins></td>
                  </tr>
                </tbody>
              </table>
            </template>

            <p class="er-audit-log-label">Raw event</p>
            <JsonViewer :value="raw" :expand-depth="1" label="Raw event" />
          </div>
        </template>
      </SheetContent>
    </Sheet>
  </section>
</template>

<style>
@layer components {
  .er-audit-log {
    display: grid;
    gap: var(--er-space-4);
    width: 100%;
    min-width: 0;
  }

  .er-audit-log-head {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: space-between;
    gap: var(--er-space-4);
  }

  .er-audit-log-head .er-button svg {
    width: 1rem;
    height: 1rem;
  }

  .er-audit-log-title {
    margin: 0;
    font-size: 1.5rem;
    font-weight: var(--er-weight-heading);
    letter-spacing: var(--er-tracking-heading);
  }

  .er-audit-log-description {
    margin: var(--er-space-1) 0 0;
    color: var(--er-muted-foreground);
  }

  .er-audit-log .er-filter-bar-controls > .er-search-input {
    flex: 1 1 calc(var(--er-space-unit) * 56);
  }

  .er-audit-log .er-filter-bar-controls > .er-date-range-picker {
    width: auto;
  }

  .er-audit-log-status {
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
  }

  .er-audit-log .er-audit-log-list {
    border: 1px solid var(--er-border);
    border-radius: var(--er-radius-lg);
  }

  .er-audit-log-day {
    display: flex;
    flex: 1;
    align-items: flex-end;
    height: 100%;
    margin: 0;
    padding: 0 var(--er-space-4) var(--er-space-2);
    border-bottom: 1px solid var(--er-border);
    color: var(--er-muted-foreground);
    font-size: 0.75rem;
    font-weight: var(--er-weight-semibold);
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .er-audit-log-row {
    display: flex;
    align-items: center;
    gap: var(--er-space-3);
    width: 100%;
    height: 100%;
    padding: 0 var(--er-space-4);
    border: 0;
    border-bottom: 1px solid var(--er-border);
    background: none;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
  }

  .er-audit-log-row:hover {
    background: var(--er-accent);
  }

  .er-audit-log-row:focus-visible {
    outline: 2px solid var(--er-ring);
    outline-offset: -2px;
  }

  .er-audit-log-row[data-severity='critical'] {
    box-shadow: inset 2px 0 var(--er-destructive);
  }

  .er-audit-log .er-audit-log-avatar[data-kind='system'],
  .er-audit-log .er-audit-log-avatar[data-kind='api-key'] {
    border-radius: var(--er-radius-sm);
  }

  .er-audit-log-key {
    width: 0.875rem;
    height: 0.875rem;
  }

  .er-audit-log-text {
    display: grid;
    flex: 1;
    min-width: 0;
  }

  .er-audit-log-summary {
    overflow: hidden;
    font-size: 0.875rem;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .er-audit-log-summary strong {
    font-weight: var(--er-weight-semibold);
  }

  .er-audit-log-meta {
    display: flex;
    gap: var(--er-space-2);
    color: var(--er-muted-foreground);
    font-size: 0.75rem;
    white-space: nowrap;
  }

  .er-audit-log-ip {
    font-family: var(--er-font-mono);
  }

  .er-audit-log-empty {
    display: grid;
    justify-items: start;
    gap: var(--er-space-3);
    padding: var(--er-space-6);
    border: 1px dashed var(--er-border);
    border-radius: var(--er-radius-lg);
    color: var(--er-muted-foreground);
  }

  .er-audit-log-empty p {
    margin: 0;
  }

  .er-sheet-content.er-audit-log-details {
    width: min(100vw, 32rem);
    max-width: 100vw;
    overflow-y: auto;
  }

  .er-audit-log-sheet-body {
    display: grid;
    gap: var(--er-space-4);
    margin-top: var(--er-space-4);
  }

  .er-audit-log-label {
    margin: var(--er-space-2) 0 0;
    color: var(--er-muted-foreground);
    font-size: 0.75rem;
    font-weight: var(--er-weight-semibold);
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .er-audit-log-changes {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.875rem;
  }

  .er-audit-log-changes :is(th, td) {
    padding: var(--er-space-2);
    border-bottom: 1px solid var(--er-border);
    text-align: left;
  }

  .er-audit-log-changes thead th {
    color: var(--er-muted-foreground);
    font-weight: var(--er-weight-medium);
  }

  .er-audit-log-changes del {
    color: var(--er-muted-foreground);
  }

  .er-audit-log-changes ins {
    text-decoration: none;
    font-weight: var(--er-weight-medium);
  }
}
</style>
