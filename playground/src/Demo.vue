<script setup lang="ts">
import { embedded } from './embed'

defineProps<{
  /** Registry name, as used in `ermine add <name>`. */
  name: string
  title: string
  description: string
  /** Span both columns on wide screens. */
  wide?: boolean
  /**
   * Other registry names this demo shows, separated by spaces. The website embeds this demo on their pages;
   * without it, a component without a demo of its own gets the first demo that uses its tag.
   */
  also?: string
}>()
</script>

<template>
  <!-- Embedded in a page of the website, only the one demo is drawn, and that page gives the heading. -->
  <section v-if="!embedded || embedded === name" :id="name" class="demo" :data-wide="wide ? '' : undefined">
    <header v-if="!embedded" class="demo-header">
      <div>
        <h2>{{ title }}</h2>
        <p>{{ description }}</p>
      </div>
      <code>ermine add {{ name }}</code>
    </header>
    <div class="demo-stage">
      <slot />
    </div>
  </section>
</template>
