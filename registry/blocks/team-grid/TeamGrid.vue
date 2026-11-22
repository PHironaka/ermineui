<script setup lang="ts">
import { computed, useId } from 'vue'
import { Avatar } from '../../ui/avatar'
import { sampleTeam, type TeamPerson } from './sample-data'

const props = withDefaults(
  defineProps<{
    title?: string
    description?: string
    people?: TeamPerson[]
    /** Most columns on a wide screen. */
    columns?: 2 | 3 | 4
    /** Heading level of the title; each person's name is one level below. */
    titleAs?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5'
  }>(),
  {
    title: 'The team',
    description: 'A small group that has run hosting at scale, and answers support tickets too.',
    people: () => sampleTeam,
    columns: 4,
    titleAs: 'h2',
  },
)

const id = useId()
const nameAs = computed(() => `h${Number(props.titleAs[1]) + 1}`)
const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
</script>

<template>
  <section class="er-team-grid" :aria-labelledby="`${id}-title`" :style="{ '--er-team-grid-columns': columns }">
    <div class="er-team-grid-header">
      <component :is="titleAs" :id="`${id}-title`" class="er-team-grid-title">{{ title }}</component>
      <p v-if="description" class="er-team-grid-description">{{ description }}</p>
    </div>
    <ul class="er-team-grid-list">
      <li v-for="person in people" :key="person.name" class="er-team-grid-person">
        <Avatar :src="person.avatar" size="lg">{{ initials(person.name) }}</Avatar>
        <div>
          <component :is="nameAs" class="er-team-grid-name">{{ person.name }}</component>
          <p class="er-team-grid-role">{{ person.role }}</p>
        </div>
        <p v-if="person.bio" class="er-team-grid-bio">{{ person.bio }}</p>
        <ul v-if="person.links?.length" class="er-team-grid-links">
          <li v-for="link in person.links" :key="link.href + link.label">
            <a :href="link.href" :aria-label="`${person.name}: ${link.label}`">{{ link.label }}</a>
          </li>
        </ul>
      </li>
    </ul>
  </section>
</template>

<style>
@layer components {
  .er-team-grid {
    container-type: inline-size;
    display: grid;
    gap: var(--er-space-8);
  }

  .er-team-grid-header {
    display: grid;
    gap: var(--er-space-2);
    max-width: 40rem;
  }

  .er-team-grid-title {
    margin: 0;
    color: var(--er-foreground);
    font-family: var(--er-font-display, inherit);
    font-size: clamp(1.5rem, 4cqi, 2.125rem);
    font-weight: var(--er-weight-semibold);
    line-height: 1.2;
  }

  .er-team-grid-description {
    margin: 0;
    color: var(--er-muted-foreground);
  }

  .er-team-grid-list {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
    gap: var(--er-space-8) var(--er-space-6);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  @container (min-width: 56rem) {
    .er-team-grid-list {
      grid-template-columns: repeat(var(--er-team-grid-columns), minmax(0, 1fr));
    }
  }

  .er-team-grid-person {
    display: grid;
    align-content: start;
    gap: var(--er-space-3);
  }

  .er-team-grid-name {
    margin: 0;
    font-size: 1rem;
    font-weight: var(--er-weight-semibold);
  }

  .er-team-grid-role {
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
  }

  .er-team-grid-bio {
    margin: 0;
    font-size: 0.9375rem;
  }

  .er-team-grid-links {
    display: flex;
    flex-wrap: wrap;
    gap: var(--er-space-3);
    margin: 0;
    padding: 0;
    list-style: none;
    font-size: 0.875rem;
  }

  .er-team-grid-links a {
    border-radius: var(--er-radius-sm);
    color: var(--er-foreground);
    font-weight: var(--er-weight-medium);
    text-underline-offset: 3px;
  }

  .er-team-grid-links a:focus-visible {
    outline: 2px solid var(--er-ring);
    outline-offset: 2px;
  }
}
</style>
