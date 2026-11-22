<script setup lang="ts">
import { computed } from 'vue'
import { responsive, type Responsive } from './space'

type Span = number | 'full'

const props = withDefaults(
  defineProps<{
    /**
     * How many columns it covers: a number, "full", or one per breakpoint, such as { base: 12, md: 6, lg: 4 }.
     * Given per breakpoint without a base, it is full width below the first one. Left out, it covers one column.
     */
    span?: Responsive<Span>
    /** The column it starts at (1 is the first), likewise per breakpoint if you like. Left out, it follows on. */
    start?: Responsive<number>
    as?: string
  }>(),
  { as: 'div' },
)

const spans = computed(() => {
  const entries = responsive(props.span)
  if (entries.length && entries[0]![0] !== 'base') entries.unshift(['base', 'full'])
  return entries
})
const starts = computed(() => responsive(props.start))

const style = computed(() => {
  const style: Record<string, string | number> = {}
  for (const [key, value] of spans.value) style[`--er-span-${key}`] = value === 'full' ? 'var(--er-grid-cols)' : value
  for (const [key, value] of starts.value) style[`--er-start-${key}`] = value
  return style
})
const attributes = computed(() => {
  const attributes: Record<string, ''> = {}
  for (const [key] of spans.value) attributes[`data-span-${key}`] = ''
  for (const [key] of starts.value) attributes[`data-start-${key}`] = ''
  return attributes
})
</script>

<template>
  <component :is="as" class="er-grid-item" v-bind="attributes" :style="style">
    <slot />
  </component>
</template>

<style>
@layer components {
  /* The span never asks for more columns than the grid has, so 12 in a 6-column grid is the whole row. */
  .er-grid-item {
    /* Reset, so an item inside another item does not inherit its span. */
    --er-span: initial;
    --er-start: initial;
    min-width: 0;
  }

  .er-grid-item[data-span-base] {
    --er-span: var(--er-span-base);
  }

  .er-grid-item[data-start-base] {
    --er-start: var(--er-start-base);
  }

  .er-grid-item:is([data-span-base], [data-start-base]) {
    grid-column: var(--er-start, auto) / span min(var(--er-span, 1), var(--er-grid-cols));
  }

  @container er-grid (width >= 30rem) {
    .er-grid-item[data-span-sm] {
      --er-span: var(--er-span-sm);
    }

    .er-grid-item[data-start-sm] {
      --er-start: var(--er-start-sm);
    }

    .er-grid-item:is([data-span-sm], [data-start-sm]) {
      grid-column: var(--er-start, auto) / span min(var(--er-span, 1), var(--er-grid-cols));
    }
  }

  @container er-grid (width >= 48rem) {
    .er-grid-item[data-span-md] {
      --er-span: var(--er-span-md);
    }

    .er-grid-item[data-start-md] {
      --er-start: var(--er-start-md);
    }

    .er-grid-item:is([data-span-md], [data-start-md]) {
      grid-column: var(--er-start, auto) / span min(var(--er-span, 1), var(--er-grid-cols));
    }
  }

  @container er-grid (width >= 64rem) {
    .er-grid-item[data-span-lg] {
      --er-span: var(--er-span-lg);
    }

    .er-grid-item[data-start-lg] {
      --er-start: var(--er-start-lg);
    }

    .er-grid-item:is([data-span-lg], [data-start-lg]) {
      grid-column: var(--er-start, auto) / span min(var(--er-span, 1), var(--er-grid-cols));
    }
  }

  @container er-grid (width >= 80rem) {
    .er-grid-item[data-span-xl] {
      --er-span: var(--er-span-xl);
    }

    .er-grid-item[data-start-xl] {
      --er-start: var(--er-start-xl);
    }

    .er-grid-item:is([data-span-xl], [data-start-xl]) {
      grid-column: var(--er-start, auto) / span min(var(--er-span, 1), var(--er-grid-cols));
    }
  }
}
</style>
