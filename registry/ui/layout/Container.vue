<script setup lang="ts">
withDefaults(
  defineProps<{
    /** The widest the content gets: sm for forms, md for articles, lg for most pages, xl for dashboards and galleries. */
    size?: 'sm' | 'md' | 'lg' | 'xl' | 'full'
    /** Add the section spacing (--er-space-section) above and below, for a band of a page. */
    section?: boolean
    as?: string
  }>(),
  { size: 'lg', section: false, as: 'div' },
)
</script>

<template>
  <!-- Centred, with the page margin (--er-margin) on either side; the size is the width of the content inside it. -->
  <component :is="as" class="er-container" :data-size="size" :data-section="section ? '' : undefined">
    <slot />
  </component>
</template>

<style>
@layer components {
  .er-container {
    --er-container-width: var(--er-container-lg);
    box-sizing: border-box;
    width: 100%;
    max-width: calc(var(--er-container-width) + 2 * var(--er-margin));
    margin-inline: auto;
    padding-inline: var(--er-margin);
  }

  .er-container[data-size='sm'] {
    --er-container-width: var(--er-container-sm);
  }

  .er-container[data-size='md'] {
    --er-container-width: var(--er-container-md);
  }

  .er-container[data-size='xl'] {
    --er-container-width: var(--er-container-xl);
  }

  .er-container[data-size='full'] {
    max-width: none;
  }

  .er-container[data-section] {
    padding-block: var(--er-space-section);
  }
}
</style>
