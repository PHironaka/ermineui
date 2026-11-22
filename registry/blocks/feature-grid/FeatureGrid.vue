<script setup lang="ts">
import { useId } from 'vue'
import { Icon } from '../../ui/icon'
import { sampleFeatureIntro, sampleFeatures, type Feature } from './sample-data'

withDefaults(
  defineProps<{
    /** A short line above the title. An empty string leaves it out. */
    eyebrow?: string
    title?: string
    /** A sentence under the title. An empty string leaves it out. */
    description?: string
    features?: Feature[]
    /** Most columns on a wide screen. Fewer are used as the space narrows. */
    columns?: 2 | 3 | 4
    /** `start` puts the heading on the left; `center` centres it over the grid. */
    align?: 'start' | 'center'
    /** Heading level of the title; each feature's title is one level below. */
    titleAs?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5'
  }>(),
  {
    eyebrow: sampleFeatureIntro.eyebrow,
    title: sampleFeatureIntro.title,
    description: sampleFeatureIntro.description,
    features: () => sampleFeatures,
    columns: 3,
    align: 'start',
    titleAs: 'h2',
  },
)

defineSlots<{
  /** Buttons or a link under the grid. */
  actions?: () => unknown
}>()

const id = useId()
const below = (tag: string) => `h${Math.min(Number(tag.slice(1)) + 1, 6)}`
</script>

<template>
  <section class="er-feature-grid" :data-align="align" :aria-labelledby="`${id}-title`">
    <div class="er-feature-grid-head">
      <p v-if="eyebrow" class="er-feature-grid-eyebrow">{{ eyebrow }}</p>
      <component :is="titleAs" :id="`${id}-title`" class="er-feature-grid-title">{{ title }}</component>
      <p v-if="description" class="er-feature-grid-description">{{ description }}</p>
    </div>

    <ul class="er-feature-grid-list" :style="{ '--er-feature-grid-columns': columns }">
      <li v-for="feature in features" :key="feature.title" class="er-feature-grid-item">
        <span v-if="feature.icon" class="er-feature-grid-icon"><Icon :name="feature.icon" /></span>
        <component :is="below(titleAs)" class="er-feature-grid-item-title">
          <a v-if="feature.href" :href="feature.href">{{ feature.title }}</a>
          <template v-else>{{ feature.title }}</template>
        </component>
        <p class="er-feature-grid-item-description">{{ feature.description }}</p>
      </li>
    </ul>

    <div v-if="$slots.actions" class="er-feature-grid-actions"><slot name="actions" /></div>
  </section>
</template>

<style>
@layer components {
  .er-feature-grid {
    container-type: inline-size;
    display: grid;
    gap: var(--er-space-10);
  }

  .er-feature-grid-head {
    display: grid;
    gap: var(--er-space-3);
    max-width: 40rem;
  }

  .er-feature-grid[data-align='center'] .er-feature-grid-head,
  .er-feature-grid[data-align='center'] .er-feature-grid-actions {
    justify-self: center;
    justify-items: center;
    text-align: center;
  }

  .er-feature-grid-eyebrow {
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
    font-weight: var(--er-weight-medium);
  }

  .er-feature-grid-title {
    margin: 0;
    color: var(--er-foreground);
    font-family: var(--er-font-display, inherit);
    font-size: clamp(1.625rem, 4cqi, 2.25rem);
    font-weight: var(--er-weight-semibold);
    line-height: 1.15;
    text-wrap: balance;
  }

  .er-feature-grid-description {
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 1.0625rem;
    line-height: 1.6;
    text-wrap: pretty;
  }

  .er-feature-grid-list {
    display: grid;
    /* As many columns as fit at 15rem each, up to the number asked for. */
    grid-template-columns: repeat(
      auto-fill,
      minmax(max(15rem, calc((100% - (var(--er-feature-grid-columns) - 1) * var(--er-space-8)) / var(--er-feature-grid-columns))), 1fr)
    );
    gap: calc(var(--er-space-unit) * 9) var(--er-space-8);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .er-feature-grid-item {
    display: grid;
    align-content: start;
    gap: var(--er-space-2);
  }

  .er-feature-grid-icon {
    display: inline-grid;
    place-items: center;
    width: 2.5rem;
    height: 2.5rem;
    margin-bottom: var(--er-space-2);
    border: 1px solid var(--er-border);
    border-radius: var(--er-radius-md);
    background: var(--er-card);
    color: var(--er-foreground);
    font-size: 1.125rem;
  }

  .er-feature-grid-item-title {
    margin: 0;
    color: var(--er-foreground);
    font-size: 1rem;
    font-weight: var(--er-weight-semibold);
  }

  .er-feature-grid-item-title a {
    border-radius: var(--er-radius-sm);
    color: inherit;
    text-decoration: none;
  }

  .er-feature-grid-item-title a:hover {
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }

  .er-feature-grid-item-title a:focus-visible {
    outline: 2px solid var(--er-ring);
    outline-offset: 2px;
  }

  .er-feature-grid-item-description {
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 0.9375rem;
    line-height: 1.6;
  }

  .er-feature-grid-actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--er-space-3);
  }
}
</style>
