<script setup lang="ts">
import { useId } from 'vue'
import { Button } from '../../ui/button'

interface Action {
  label: string
  href: string
}

withDefaults(
  defineProps<{
    title?: string
    description?: string
    /** `null` leaves the button out. */
    primaryAction?: Action | null
    secondaryAction?: Action | null
    /** `primary` fills the band with the brand colour; `muted` uses a quiet grey. */
    variant?: 'primary' | 'muted'
    align?: 'start' | 'center'
    titleAs?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
  }>(),
  {
    title: 'Ship your next release with confidence',
    description: 'Start free, invite your team when you are ready, and only pay once you outgrow the free plan.',
    primaryAction: () => ({ label: 'Start free', href: '#' }),
    secondaryAction: () => ({ label: 'Talk to sales', href: '#' }),
    variant: 'primary',
    align: 'center',
    titleAs: 'h2',
  },
)

defineSlots<{
  /** Replaces the buttons. */
  actions?: () => unknown
}>()

const id = useId()
</script>

<template>
  <section class="er-call-to-action" :data-variant="variant" :data-align="align" :aria-labelledby="`${id}-title`">
    <div class="er-call-to-action-copy">
      <component :is="titleAs" :id="`${id}-title`" class="er-call-to-action-title">{{ title }}</component>
      <p v-if="description" class="er-call-to-action-description">{{ description }}</p>
    </div>
    <div class="er-call-to-action-actions">
      <slot name="actions">
        <Button v-if="primaryAction" as="a" size="lg" :variant="variant === 'primary' ? 'secondary' : 'default'" :href="primaryAction.href">{{ primaryAction.label }}</Button>
        <Button v-if="secondaryAction" as="a" size="lg" variant="ghost" class="er-call-to-action-secondary" :href="secondaryAction.href">{{ secondaryAction.label }}</Button>
      </slot>
    </div>
  </section>
</template>

<style>
@layer components {
  .er-call-to-action {
    container-type: inline-size;
    display: grid;
    gap: var(--er-space-6);
    padding: clamp(2rem, 6cqi, 3.5rem) clamp(1.25rem, 6cqi, 3.5rem);
    border-radius: var(--er-radius-xl, var(--er-radius-lg));
  }

  .er-call-to-action[data-variant='primary'] {
    background: var(--er-primary);
    color: var(--er-primary-foreground);
  }

  .er-call-to-action[data-variant='muted'] {
    border: 1px solid var(--er-border);
    background: var(--er-muted);
    color: var(--er-foreground);
  }

  .er-call-to-action[data-align='center'] {
    justify-items: center;
    text-align: center;
  }

  .er-call-to-action-copy {
    display: grid;
    gap: var(--er-space-3);
    max-width: 38rem;
  }

  .er-call-to-action-title {
    margin: 0;
    font-family: var(--er-font-display, inherit);
    font-size: clamp(1.5rem, 4.5cqi, 2.25rem);
    font-weight: var(--er-weight-semibold);
    line-height: 1.15;
    text-wrap: balance;
  }

  .er-call-to-action-description {
    margin: 0;
    font-size: 1.0625rem;
  }

  .er-call-to-action-actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--er-space-3);
  }

  .er-call-to-action[data-align='center'] .er-call-to-action-actions {
    justify-content: center;
  }

  /* On the brand colour, the quiet button takes the band's text colour. */
  .er-call-to-action[data-variant='primary'] .er-call-to-action-secondary {
    color: inherit;
  }

  .er-call-to-action[data-variant='primary'] .er-call-to-action-secondary:hover {
    background: color-mix(in oklab, currentColor 14%, transparent);
  }

  .er-call-to-action[data-variant='primary'] .er-button:focus-visible {
    outline-color: var(--er-primary-foreground);
  }
}
</style>
