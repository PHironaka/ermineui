<script setup lang="ts">
import { useId } from 'vue'
import { sampleLogos, type Logo } from './sample-data'

withDefaults(
  defineProps<{
    /** The line above the logos. An empty string leaves it out (then give the list an `aria-label`). */
    title?: string
    logos?: Logo[]
    /** Show logos in their own colours instead of in the text colour, faded. */
    color?: boolean
  }>(),
  { title: 'Trusted by teams at', logos: () => sampleLogos },
)

const id = useId()
</script>

<template>
  <div class="er-logo-cloud" :data-color="color || undefined">
    <p v-if="title" :id="id" class="er-logo-cloud-title">{{ title }}</p>
    <ul class="er-logo-cloud-list" :aria-labelledby="title ? id : undefined">
      <li v-for="logo in logos" :key="logo.name">
        <component :is="logo.href ? 'a' : 'span'" :href="logo.href" class="er-logo-cloud-item">
          <img v-if="logo.src" :src="logo.src" :alt="logo.name" loading="lazy" />
          <span v-else class="er-logo-cloud-name">{{ logo.name }}</span>
        </component>
      </li>
    </ul>
  </div>
</template>

<style>
@layer components {
  .er-logo-cloud {
    display: grid;
    gap: var(--er-space-5);
  }

  .er-logo-cloud-title {
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
    font-weight: var(--er-weight-medium);
    text-align: center;
  }

  .er-logo-cloud-list {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: var(--er-space-5) var(--er-space-10);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .er-logo-cloud-item {
    display: flex;
    align-items: center;
    height: 2rem;
    border-radius: var(--er-radius-sm);
    color: var(--er-muted-foreground);
    text-decoration: none;
    transition: color var(--er-duration);
  }

  a.er-logo-cloud-item:hover {
    color: var(--er-foreground);
  }

  a.er-logo-cloud-item:focus-visible {
    outline: 2px solid var(--er-ring);
    outline-offset: 4px;
  }

  .er-logo-cloud-item img {
    max-width: 8rem;
    height: 100%;
    object-fit: contain;
  }

  /* Images are greyed to match unless the logos keep their colours. */
  .er-logo-cloud:not([data-color]) .er-logo-cloud-item img {
    filter: grayscale(1);
    opacity: 0.7;
  }

  .er-logo-cloud-name {
    font-family: var(--er-font-display, inherit);
    font-size: 1.25rem;
    font-weight: var(--er-weight-semibold);
    letter-spacing: -0.02em;
  }
}
</style>
