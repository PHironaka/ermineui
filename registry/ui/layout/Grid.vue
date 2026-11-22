<script setup lang="ts">
import { computed } from 'vue'
import { space, type Space } from './space'

const props = withDefaults(
  defineProps<{
    /** How many columns. Leave it out for the theme's --er-grid-columns, 12 by default. */
    columns?: number
    /** Instead of fixed columns, as many as fit at this width each (a card gallery): "16rem", for example. */
    minItemWidth?: string
    /** Space between columns, and between rows unless rowGap says otherwise. */
    gap?: Space
    rowGap?: Space
    /** Where items sit in their row when they are not all the same height. */
    align?: 'stretch' | 'start' | 'center' | 'end'
    as?: string
  }>(),
  { gap: 'gutter', align: 'stretch', as: 'div' },
)

const style = computed(() => ({
  '--er-grid-cols': props.columns ?? 'var(--er-grid-columns)',
  '--er-grid-min': props.minItemWidth,
  '--er-grid-gap': space(props.gap),
  '--er-grid-row-gap': props.rowGap === undefined ? undefined : space(props.rowGap),
}))
</script>

<template>
  <!-- The grid is also a size container: items change their span by the grid's width, not the screen's,
       so the same grid works in a sidebar, a card or the whole page. -->
  <component :is="as" class="er-grid" :data-auto="minItemWidth ? '' : undefined" :data-align="align" :style="style">
    <slot />
  </component>
</template>

<style>
@layer components {
  .er-grid {
    container: er-grid / inline-size;
    display: grid;
    grid-template-columns: repeat(var(--er-grid-cols), minmax(0, 1fr));
    /* The column gap never takes more than half of each column's share of the width, so a 12-column grid in
       a narrow box (a sidebar on a wide screen, where the gutter is wide) still has room for its columns. */
    gap: var(--er-grid-row-gap, var(--er-grid-gap)) min(var(--er-grid-gap), 100% / (var(--er-grid-cols) * 2));
    align-items: stretch;
  }

  .er-grid[data-auto] {
    grid-template-columns: repeat(auto-fill, minmax(min(100%, var(--er-grid-min)), 1fr));
    column-gap: var(--er-grid-gap);
  }

  .er-grid[data-align='start'] {
    align-items: start;
  }

  .er-grid[data-align='center'] {
    align-items: center;
  }

  .er-grid[data-align='end'] {
    align-items: end;
  }
}
</style>
