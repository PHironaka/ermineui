<script setup lang="ts">
import { computed, useId } from 'vue'
import { Button } from '../../ui/button'
import { formatDate, today } from '../../ui/calendar'
import { sampleIncidents, sampleServices, type IncidentUpdate, type ServiceState, type StatusIncident, type StatusService } from './sample-data'

const props = withDefaults(
  defineProps<{
    title?: string
    services?: StatusService[]
    /** Newest first. An empty list says there have been none. */
    incidents?: StatusIncident[]
    /** Show a "Get updates" button. */
    subscribe?: boolean
    locale?: string
    /** Time zone the incident updates are written in. Fixed by default, so server and browser agree. */
    timeZone?: string
    titleAs?: string
  }>(),
  {
    title: 'System status',
    services: () => sampleServices(today()),
    incidents: () => sampleIncidents,
    subscribe: true,
    locale: 'en-US',
    timeZone: 'UTC',
    titleAs: 'h2',
  },
)

const emit = defineEmits<{
  /** "Get updates" was pressed. */
  subscribe: []
}>()

const id = useId()
const subheading = computed(() => (/^h[1-5]$/.test(props.titleAs) ? `h${Number(props.titleAs[1]) + 1}` : 'h3'))

const stateLabel: Record<ServiceState, string> = {
  operational: 'Operational',
  degraded: 'Degraded performance',
  outage: 'Outage',
  maintenance: 'Under maintenance',
}
const updateLabel: Record<IncidentUpdate['state'], string> = {
  investigating: 'Investigating',
  identified: 'Identified',
  monitoring: 'Monitoring',
  resolved: 'Resolved',
}

/** The worst state across every service sets the banner. */
const overall = computed<ServiceState>(() => {
  const order: ServiceState[] = ['outage', 'degraded', 'maintenance', 'operational']
  return order.find((state) => props.services.some((service) => service.state === state)) ?? 'operational'
})
const headline = computed(
  () =>
    ({
      operational: 'All systems operational',
      degraded: 'Some systems are running slowly',
      outage: 'Some systems are down',
      maintenance: 'Maintenance is under way',
    })[overall.value],
)

function uptime(service: StatusService) {
  const days = service.history.filter((day) => day.state)
  if (!days.length) return undefined
  const down = days.reduce((sum, day) => sum + (day.state === 'operational' || day.state === 'maintenance' ? 0 : (day.downtime ?? 0)), 0)
  return 100 - (down / (days.length * 1440)) * 100
}
const percent = (value: number | undefined) =>
  value === undefined ? 'No data' : `${new Intl.NumberFormat(props.locale, { maximumFractionDigits: 2, minimumFractionDigits: 2 }).format(value)}%`
const badDays = (service: StatusService) => service.history.filter((day) => day.state && day.state !== 'operational')
const day = (date: string) => formatDate(date, props.locale, { dateStyle: 'medium' })
const dayTitle = (entry: StatusService['history'][number]) =>
  `${day(entry.date)}: ${entry.state ? stateLabel[entry.state] : 'No data'}${entry.downtime ? `, ${entry.downtime} min` : ''}`
const summary = (service: StatusService) => {
  const bad = badDays(service).length
  return `Last ${service.history.length} days: ${percent(uptime(service))} uptime, ${bad === 0 ? 'no days' : bad === 1 ? '1 day' : `${bad} days`} with issues`
}

const time = (value: string) =>
  // dateStyle cannot be combined with timeZoneName, so the parts are spelled out.
  new Intl.DateTimeFormat(props.locale, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: props.timeZone,
    timeZoneName: 'short',
  }).format(new Date(value))
const isOpen = (incident: StatusIncident) => incident.updates[0]?.state !== 'resolved'
const serviceNames = (incident: StatusIncident) =>
  (incident.services ?? []).map((serviceId) => props.services.find((service) => service.id === serviceId)?.name ?? serviceId).join(', ')
</script>

<template>
  <section class="er-status-page" :aria-labelledby="`${id}-title`">
    <header class="er-status-page-header">
      <component :is="titleAs" :id="`${id}-title`" class="er-status-page-title">{{ title }}</component>
      <Button v-if="subscribe" variant="outline" size="sm" @click="emit('subscribe')">Get updates</Button>
    </header>

    <p class="er-status-page-banner" :data-state="overall">
      <span class="er-status-page-dot" aria-hidden="true" />
      {{ headline }}
    </p>

    <section class="er-status-page-group" :aria-labelledby="`${id}-services`">
      <component :is="subheading" :id="`${id}-services`" class="er-status-page-heading">Services</component>
      <ul class="er-status-page-services">
        <li v-for="service in services" :key="service.id" class="er-status-page-service">
          <div class="er-status-page-row">
            <span class="er-status-page-name">{{ service.name }}</span>
            <span class="er-status-page-state" :data-state="service.state">
              <span class="er-status-page-dot" aria-hidden="true" />
              {{ stateLabel[service.state] }}
            </span>
          </div>
          <!-- Ninety bars are a picture: screen readers get the summary, and the days with issues are listed below. -->
          <div class="er-status-page-bars" role="img" :aria-label="summary(service)">
            <span v-for="entry in service.history" :key="entry.date" class="er-status-page-bar" :data-state="entry.state ?? 'none'" :title="dayTitle(entry)" />
          </div>
          <div class="er-status-page-scale" aria-hidden="true">
            <span>{{ service.history.length }} days ago</span>
            <span>{{ percent(uptime(service)) }} uptime</span>
            <span>Today</span>
          </div>
          <details v-if="badDays(service).length" class="er-status-page-days">
            <summary>{{ badDays(service).length === 1 ? '1 day' : `${badDays(service).length} days` }} with issues</summary>
            <ul>
              <li v-for="entry in badDays(service)" :key="entry.date">{{ dayTitle(entry) }}</li>
            </ul>
          </details>
        </li>
      </ul>
    </section>

    <section class="er-status-page-group" :aria-labelledby="`${id}-incidents`">
      <component :is="subheading" :id="`${id}-incidents`" class="er-status-page-heading">Incidents</component>
      <p v-if="!incidents.length" class="er-status-page-muted">No incidents reported.</p>
      <article v-for="incident in incidents" :key="incident.id" class="er-status-page-incident" :data-open="isOpen(incident) || undefined" :aria-labelledby="`${id}-${incident.id}`">
        <component :is="`h${Math.min(6, Number(subheading[1]) + 1)}`" :id="`${id}-${incident.id}`" class="er-status-page-incident-title">
          {{ incident.title }}
        </component>
        <p v-if="incident.services?.length" class="er-status-page-muted">Affected: {{ serviceNames(incident) }}</p>
        <ol class="er-status-page-updates">
          <li v-for="update in incident.updates" :key="update.at">
            <p>
              <strong>{{ updateLabel[update.state] }}</strong>
              {{ update.message }}
            </p>
            <time :datetime="update.at" class="er-status-page-muted">{{ time(update.at) }}</time>
          </li>
        </ol>
      </article>
    </section>
  </section>
</template>

<style>
@layer components {
  .er-status-page {
    container-type: inline-size;
    display: grid;
    gap: var(--er-space-6);
  }

  .er-status-page-header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--er-space-3);
  }

  .er-status-page-title {
    margin: 0;
    color: var(--er-foreground);
    font-family: var(--er-font-display, inherit);
    font-size: 1.5rem;
    font-weight: var(--er-weight-semibold);
  }

  /* Each state carries its colour on the dot; the words say the same thing. */
  .er-status-page [data-state='operational'] {
    --er-status-colour: var(--er-success);
  }

  .er-status-page [data-state='degraded'] {
    --er-status-colour: var(--er-warning);
  }

  .er-status-page [data-state='outage'] {
    --er-status-colour: var(--er-destructive);
  }

  .er-status-page [data-state='maintenance'] {
    --er-status-colour: var(--er-info);
  }

  .er-status-page [data-state='none'] {
    --er-status-colour: var(--er-muted);
  }

  .er-status-page-dot {
    display: inline-block;
    flex-shrink: 0;
    width: 0.625rem;
    height: 0.625rem;
    border-radius: 50%;
    background: var(--er-status-colour);
  }

  .er-status-page-banner {
    display: flex;
    align-items: center;
    gap: calc(var(--er-space-unit) * 2.5);
    margin: 0;
    padding: var(--er-space-4) var(--er-space-5);
    border: 1px solid color-mix(in oklab, var(--er-status-colour) 45%, var(--er-border));
    border-radius: var(--er-radius-lg);
    background: color-mix(in oklab, var(--er-status-colour) 10%, var(--er-background));
    color: var(--er-foreground);
    font-size: 1.0625rem;
    font-weight: var(--er-weight-semibold);
  }

  .er-status-page-banner .er-status-page-dot {
    width: 0.75rem;
    height: 0.75rem;
  }

  .er-status-page-group {
    display: grid;
    gap: var(--er-space-3);
  }

  .er-status-page-heading {
    margin: 0;
    font-size: 1rem;
    font-weight: var(--er-weight-semibold);
  }

  .er-status-page-services {
    margin: 0;
    padding: 0;
    border: 1px solid var(--er-border);
    border-radius: var(--er-radius-lg);
    list-style: none;
  }

  .er-status-page-service {
    display: grid;
    gap: var(--er-space-2);
    padding: var(--er-space-4) var(--er-space-5);
  }

  .er-status-page-service + .er-status-page-service {
    border-top: 1px solid var(--er-border);
  }

  .er-status-page-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--er-space-2);
  }

  .er-status-page-name {
    font-weight: var(--er-weight-medium);
  }

  .er-status-page-state {
    display: inline-flex;
    align-items: center;
    gap: calc(var(--er-space-unit) * 1.5);
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
  }

  .er-status-page-bars {
    display: flex;
    gap: 2px;
    height: 2rem;
  }

  .er-status-page-bar {
    flex: 1;
    min-width: 0;
    border-radius: 2px;
    background: var(--er-status-colour);
  }

  .er-status-page-bar[data-state='operational'] {
    background: color-mix(in oklab, var(--er-success) 70%, var(--er-background));
  }

  .er-status-page-scale {
    display: flex;
    justify-content: space-between;
    color: var(--er-muted-foreground);
    font-size: 0.75rem;
  }

  .er-status-page-days {
    font-size: 0.8125rem;
  }

  .er-status-page-days summary {
    width: fit-content;
    border-radius: var(--er-radius-sm);
    color: var(--er-muted-foreground);
    cursor: pointer;
  }

  .er-status-page-days summary:focus-visible {
    outline: 2px solid var(--er-ring);
    outline-offset: 2px;
  }

  .er-status-page-days ul {
    margin: calc(var(--er-space-unit) * 1.5) 0 0;
    padding-left: var(--er-space-5);
  }

  .er-status-page-muted {
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 0.8125rem;
  }

  .er-status-page-incident {
    display: grid;
    gap: var(--er-space-2);
    padding: var(--er-space-4) var(--er-space-5);
    border: 1px solid var(--er-border);
    border-radius: var(--er-radius-lg);
  }

  .er-status-page-incident[data-open] {
    border-color: color-mix(in oklab, var(--er-warning) 50%, var(--er-border));
  }

  .er-status-page-incident-title {
    margin: 0;
    font-size: 0.9375rem;
    font-weight: var(--er-weight-semibold);
  }

  .er-status-page-updates {
    display: grid;
    gap: var(--er-space-3);
    margin: var(--er-space-1) 0 0;
    padding: 0 0 0 var(--er-space-4);
    border-left: 2px solid var(--er-border);
    list-style: none;
  }

  .er-status-page-updates p {
    margin: 0 0 0.125rem;
    font-size: 0.875rem;
  }
}
</style>
