<script setup lang="ts">
import { computed, useId } from 'vue'
import { CountUp } from '../../ui/count-up'
import { sampleStats, type Stat } from './sample-data'

const props = withDefaults(
  defineProps<{
    /** An empty string leaves the heading out (then give the band an `aria-label`). */
    title?: string
    description?: string
    stats?: Stat[]
    /** Count up to each number as it scrolls into view. Reduced motion shows the numbers straight away. */
    animate?: boolean
    locale?: string
    titleAs?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
  }>(),
  {
    title: 'Built to keep up',
    description: '',
    stats: () => sampleStats,
    animate: true,
    locale: 'en-US',
    titleAs: 'h2',
  },
)

const id = useId()
const formatter = (stat: Stat) => {
  const number = new Intl.NumberFormat(props.locale, { minimumFractionDigits: stat.decimals ?? 0, maximumFractionDigits: stat.decimals ?? 0 })
  return (value: number) => `${stat.prefix ?? ''}${number.format(value)}${stat.suffix ?? ''}`
}
const columns = computed(() => Math.min(4, Math.max(1, props.stats.length)))
</script>

<template>
  <section class="er-stats-band" :aria-labelledby="title ? `${id}-title` : undefined">
    <div v-if="title || description" class="er-stats-band-header">
      <component :is="titleAs" v-if="title" :id="`${id}-title`" class="er-stats-band-title">{{ title }}</component>
      <p v-if="description" class="er-stats-band-description">{{ description }}</p>
    </div>
    <!-- Each number is the description of its term; the number is drawn first. -->
    <dl class="er-stats-band-list" :style="{ '--er-stats-band-columns': columns }">
      <div v-for="stat in stats" :key="stat.label" class="er-stats-band-item">
        <dt class="er-stats-band-label">{{ stat.label }}</dt>
        <dd class="er-stats-band-value">
          <CountUp v-if="animate" :value="stat.value" :format="formatter(stat)" />
          <template v-else>{{ formatter(stat)(stat.value) }}</template>
        </dd>
        <dd v-if="stat.description" class="er-stats-band-note">{{ stat.description }}</dd>
      </div>
    </dl>
  </section>
</template>

<style>
@layer components {
  .er-stats-band {
    container-type: inline-size;
    display: grid;
    gap: var(--er-space-8);
  }

  .er-stats-band-header {
    display: grid;
    gap: var(--er-space-2);
    max-width: 40rem;
  }

  .er-stats-band-title {
    margin: 0;
    color: var(--er-foreground);
    font-family: var(--er-font-display, inherit);
    font-size: clamp(1.5rem, 4cqi, 2.125rem);
    font-weight: var(--er-weight-semibold);
    line-height: 1.2;
  }

  .er-stats-band-description {
    margin: 0;
    color: var(--er-muted-foreground);
  }

  .er-stats-band-list {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--er-space-6);
    margin: 0;
  }

  @container (min-width: 44rem) {
    .er-stats-band-list {
      grid-template-columns: repeat(var(--er-stats-band-columns), minmax(0, 1fr));
    }
  }

  .er-stats-band-item {
    display: flex;
    flex-direction: column;
    gap: var(--er-space-1);
    padding-left: var(--er-space-4);
    border-left: 2px solid var(--er-border);
  }

  .er-stats-band-value {
    order: -1;
    margin: 0;
    color: var(--er-foreground);
    font-family: var(--er-font-display, inherit);
    font-size: clamp(1.875rem, 5cqi, 2.75rem);
    font-weight: var(--er-weight-semibold);
    font-variant-numeric: tabular-nums;
    line-height: 1.1;
  }

  .er-stats-band-label {
    color: var(--er-muted-foreground);
    font-size: 0.9375rem;
  }

  .er-stats-band-note {
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 0.8125rem;
  }
}
</style>
