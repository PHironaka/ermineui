<script setup lang="ts">
import { computed } from 'vue'
import { space, type Space } from './space'

const props = withDefaults(
  defineProps<{
    /** Down the page (column) or across it (row). */
    direction?: 'column' | 'row'
    /** The space between children, a step of the scale: 4 is 1rem by default. */
    gap?: Space
    /** Cross-axis alignment of the children. */
    align?: 'stretch' | 'start' | 'center' | 'end' | 'baseline'
    /** Main-axis distribution of the children. */
    justify?: 'start' | 'center' | 'end' | 'between'
    /** In a row, let children move to the next line when they run out of room. */
    wrap?: boolean
    as?: string
  }>(),
  { direction: 'column', gap: 4, wrap: false, as: 'div' },
)

const style = computed(() => ({ '--er-stack-gap': space(props.gap) }))
</script>

<template>
  <component
    :is="as"
    class="er-stack"
    :data-direction="direction"
    :data-align="align"
    :data-justify="justify"
    :data-wrap="wrap ? '' : undefined"
    :style="style"
  >
    <slot />
  </component>
</template>

<style>
@layer components {
  .er-stack {
    display: flex;
    flex-direction: column;
    gap: var(--er-stack-gap);
  }

  .er-stack[data-direction='row'] {
    flex-direction: row;
    align-items: center;
  }

  .er-stack[data-wrap] {
    flex-wrap: wrap;
  }

  .er-stack[data-align='stretch'] {
    align-items: stretch;
  }

  .er-stack[data-align='start'] {
    align-items: flex-start;
  }

  .er-stack[data-align='center'] {
    align-items: center;
  }

  .er-stack[data-align='end'] {
    align-items: flex-end;
  }

  .er-stack[data-align='baseline'] {
    align-items: baseline;
  }

  .er-stack[data-justify='start'] {
    justify-content: flex-start;
  }

  .er-stack[data-justify='center'] {
    justify-content: center;
  }

  .er-stack[data-justify='end'] {
    justify-content: flex-end;
  }

  .er-stack[data-justify='between'] {
    justify-content: space-between;
  }
}
</style>
