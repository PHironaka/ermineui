<script setup lang="ts">
import { computed, ref } from 'vue'
import { Button } from '../../ui/button'
import { Countdown } from '../../ui/countdown'

const props = withDefaults(
  defineProps<{
    title?: string
    description?: string
    /** When the work should be over, as an ISO date and time. Leave out when it is not known. */
    until?: string
    /** Time zone the end time is written in. Fixed by default, so server and browser agree. */
    timeZone?: string
    locale?: string
    /** Where progress is posted, such as a status page. */
    statusHref?: string
    statusLabel?: string
    /** Heading level of the title. A page of its own wants h1. */
    titleAs?: string
  }>(),
  {
    title: 'Down for planned maintenance',
    description: 'We are moving to new database servers to make things faster. Your data is safe, and nothing you have deployed is affected.',
    timeZone: 'UTC',
    locale: 'en-US',
    statusLabel: 'Follow progress on the status page',
    titleAs: 'h1',
  },
)

const emit = defineEmits<{
  /** "Check again" was pressed, or the expected end arrived. Reload, or ask whether you are back. */
  retry: []
}>()

/** Set once the expected end has passed without the page being replaced. */
const overdue = ref(false)
const endsAt = computed(() => {
  if (!props.until) return ''
  return new Intl.DateTimeFormat(props.locale, {
    weekday: 'short',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: props.timeZone,
    timeZoneName: 'short',
  }).format(new Date(props.until))
})

function done() {
  overdue.value = true
  emit('retry')
}
</script>

<template>
  <section class="er-maintenance">
    <svg class="er-maintenance-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
    </svg>
    <component :is="titleAs" class="er-maintenance-title">{{ title }}</component>
    <p v-if="description" class="er-maintenance-description">{{ description }}</p>

    <div v-if="until" class="er-maintenance-when">
      <p v-if="overdue" class="er-maintenance-note" role="status">This is taking longer than planned. Thanks for bearing with us.</p>
      <template v-else>
        <p class="er-maintenance-note">Expected back by {{ endsAt }}</p>
        <Countdown :to="until" label="Time until we are back" done-text="Any moment now" @done="done" />
      </template>
    </div>

    <div class="er-maintenance-actions">
      <Button variant="outline" @click="emit('retry')">Check again</Button>
      <Button v-if="statusHref" as="a" variant="ghost" :href="statusHref">{{ statusLabel }}</Button>
      <slot />
    </div>
  </section>
</template>

<style>
@layer components {
  .er-maintenance {
    display: grid;
    justify-items: center;
    gap: var(--er-space-3);
    width: 100%;
    max-width: 34rem;
    margin-inline: auto;
    padding-block: var(--er-space-8);
    text-align: center;
  }

  .er-maintenance-icon {
    width: 2.75rem;
    height: 2.75rem;
    margin-bottom: var(--er-space-2);
    padding: calc(var(--er-space-unit) * 2.5);
    border-radius: 50%;
    background: var(--er-muted);
    color: var(--er-muted-foreground);
  }

  .er-maintenance-title {
    margin: 0;
    color: var(--er-foreground);
    font-family: var(--er-font-display, inherit);
    font-size: clamp(1.5rem, 5vw, 2rem);
    font-weight: var(--er-weight-semibold);
    line-height: 1.2;
    text-wrap: balance;
  }

  .er-maintenance-description {
    margin: 0;
    color: var(--er-muted-foreground);
  }

  .er-maintenance-when {
    display: grid;
    justify-items: center;
    gap: var(--er-space-3);
    margin-top: var(--er-space-3);
  }

  .er-maintenance-note {
    margin: 0;
    font-weight: var(--er-weight-medium);
  }

  .er-maintenance-actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: var(--er-space-2);
    margin-top: var(--er-space-3);
  }
}
</style>
