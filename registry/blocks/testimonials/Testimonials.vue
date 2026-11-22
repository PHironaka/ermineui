<script setup lang="ts">
import { computed, useId } from 'vue'
import { Avatar } from '../../ui/avatar'
import { sampleTestimonialIntro, sampleTestimonials, type Testimonial } from './sample-data'

const props = withDefaults(
  defineProps<{
    /** A short line above the title. An empty string leaves it out. */
    eyebrow?: string
    /** An empty string leaves the heading out; then pass `label` so the section still has a name. */
    title?: string
    items?: Testimonial[]
    /** `grid`: every quote the same size. `featured`: the first quote large, the rest below it. */
    layout?: 'grid' | 'featured'
    /** Accessible name of the section when there is no title. */
    label?: string
    titleAs?: string
  }>(),
  {
    eyebrow: sampleTestimonialIntro.eyebrow,
    title: sampleTestimonialIntro.title,
    items: () => sampleTestimonials,
    layout: 'grid',
    label: 'Testimonials',
    titleAs: 'h2',
  },
)

const id = useId()
const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

const featured = computed(() => (props.layout === 'featured' ? props.items[0] : undefined))
const rest = computed(() => (featured.value ? props.items.slice(1) : props.items))
</script>

<template>
  <section
    class="er-testimonials"
    :data-layout="layout"
    :aria-labelledby="title ? `${id}-title` : undefined"
    :aria-label="title ? undefined : label"
  >
    <div v-if="title" class="er-testimonials-head">
      <p v-if="eyebrow" class="er-testimonials-eyebrow">{{ eyebrow }}</p>
      <component :is="titleAs" :id="`${id}-title`" class="er-testimonials-title">{{ title }}</component>
    </div>

    <figure v-if="featured" class="er-testimonials-featured">
      <blockquote><p>{{ featured.quote }}</p></blockquote>
      <figcaption>
        <Avatar :src="featured.avatar" size="lg">{{ initials(featured.name) }}</Avatar>
        <span><strong>{{ featured.name }}</strong><span v-if="featured.role">{{ featured.role }}</span></span>
      </figcaption>
    </figure>

    <ul v-if="rest.length" class="er-testimonials-list">
      <li v-for="item in rest" :key="item.name">
        <figure class="er-testimonials-card">
          <blockquote><p>{{ item.quote }}</p></blockquote>
          <figcaption>
            <Avatar :src="item.avatar">{{ initials(item.name) }}</Avatar>
            <span><strong>{{ item.name }}</strong><span v-if="item.role">{{ item.role }}</span></span>
          </figcaption>
        </figure>
      </li>
    </ul>
  </section>
</template>

<style>
@layer components {
  .er-testimonials {
    display: grid;
    gap: var(--er-space-10);
  }

  .er-testimonials-head {
    display: grid;
    gap: var(--er-space-3);
  }

  .er-testimonials-eyebrow {
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
    font-weight: var(--er-weight-medium);
  }

  .er-testimonials-title {
    margin: 0;
    color: var(--er-foreground);
    font-family: var(--er-font-display, inherit);
    font-size: clamp(1.625rem, 4vw, 2.25rem);
    font-weight: var(--er-weight-semibold);
    line-height: 1.15;
    text-wrap: balance;
  }

  .er-testimonials figure {
    display: flex;
    flex-direction: column;
    gap: var(--er-space-5);
    margin: 0;
  }

  .er-testimonials blockquote {
    flex: 1;
    margin: 0;
    color: var(--er-foreground);
  }

  .er-testimonials blockquote p {
    margin: 0;
    line-height: 1.6;
    text-wrap: pretty;
  }

  .er-testimonials blockquote p::before {
    content: open-quote;
  }

  .er-testimonials blockquote p::after {
    content: close-quote;
  }

  .er-testimonials figcaption {
    display: flex;
    align-items: center;
    gap: var(--er-space-3);
    font-size: 0.875rem;
  }

  .er-testimonials figcaption > span {
    display: grid;
  }

  .er-testimonials figcaption strong {
    color: var(--er-foreground);
    font-weight: var(--er-weight-semibold);
  }

  .er-testimonials figcaption span span {
    color: var(--er-muted-foreground);
  }

  .er-testimonials-featured {
    max-width: 48rem;
  }

  .er-testimonials-featured blockquote p {
    font-family: var(--er-font-display, inherit);
    font-size: clamp(1.25rem, 3vw, 1.625rem);
    line-height: 1.45;
  }

  .er-testimonials-list {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr));
    gap: var(--er-space-4);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .er-testimonials-card {
    height: 100%;
    padding: var(--er-space-6);
    border: 1px solid var(--er-border);
    border-radius: var(--er-radius-lg);
    background: var(--er-card);
  }
}
</style>
