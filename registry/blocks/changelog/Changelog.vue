<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { SegmentedControl, SegmentedControlItem } from '../../ui/segmented-control'
import { sampleReleases, type ChangeKind, type Release } from './sample-data'

const props = withDefaults(
  defineProps<{
    title?: string
    /** A sentence under the title. An empty string leaves it out. */
    description?: string
    /** Newest first. */
    releases?: Release[]
    /** A link for following along, such as an RSS feed. `null` leaves it out. */
    feed?: { label: string; href: string } | null
    /** Show the filter by kind of change. */
    filter?: boolean
    /** The words for each kind of change. */
    kinds?: Record<ChangeKind, string>
    /** Heading level of the title; each version is one level below. */
    titleAs?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5'
  }>(),
  {
    title: 'Changelog',
    description: 'What changed in Northwind, release by release.',
    releases: () => sampleReleases,
    feed: () => ({ label: 'RSS feed', href: '#rss' }),
    filter: true,
    kinds: () => ({ new: 'New', improved: 'Improved', fixed: 'Fixed' }),
    titleAs: 'h1',
  },
)

const id = useId()
const showing = ref<'all' | ChangeKind>('all')
const level = computed(() => `h${Math.min(Number(props.titleAs.slice(1)) + 1, 6)}`)
// The version doubles as a link target, so a release can be shared as changelog#v4-2-0.
const anchor = (version: string) => `v${version.replace(/[^a-z0-9]+/gi, '-')}`

const shown = computed(() =>
  props.releases
    .map((release) => ({
      ...release,
      changes: showing.value === 'all' ? release.changes : release.changes.filter((change) => change.kind === showing.value),
    }))
    .filter((release) => release.changes.length > 0),
)
</script>

<template>
  <section class="er-changelog" :aria-labelledby="`${id}-title`">
    <header class="er-changelog-head">
      <div>
        <component :is="titleAs" :id="`${id}-title`" class="er-changelog-title">{{ title }}</component>
        <p v-if="description" class="er-changelog-description">{{ description }}</p>
      </div>
      <a v-if="feed" class="er-changelog-feed" :href="feed.href">{{ feed.label }}</a>
    </header>

    <SegmentedControl v-if="filter" v-model="showing" label="Show changes" size="sm">
      <SegmentedControlItem value="all">All</SegmentedControlItem>
      <SegmentedControlItem v-for="(word, kind) in kinds" :key="kind" :value="kind">{{ word }}</SegmentedControlItem>
    </SegmentedControl>

    <ol class="er-changelog-list">
      <li v-for="release in shown" :id="anchor(release.version)" :key="release.version" class="er-changelog-release">
        <div class="er-changelog-when">
          <time :datetime="release.datetime">{{ release.date }}</time>
        </div>
        <div class="er-changelog-body">
          <component :is="level" class="er-changelog-version">{{ release.version }}</component>
          <p v-if="release.summary" class="er-changelog-summary">{{ release.summary }}</p>
          <ul class="er-changelog-changes">
            <li v-for="change in release.changes" :key="change.text" :data-kind="change.kind">
              <span class="er-changelog-kind">{{ kinds[change.kind] }}<span class="er-changelog-sr">:</span></span>
              {{ change.text }}
            </li>
          </ul>
        </div>
      </li>
    </ol>
    <p v-if="!shown.length" class="er-changelog-none">No changes of this kind yet.</p>
  </section>
</template>

<style>
@layer components {
  .er-changelog {
    container-type: inline-size;
    display: grid;
    gap: var(--er-space-6);
  }

  .er-changelog-head {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: space-between;
    gap: var(--er-space-4);
  }

  .er-changelog-title {
    margin: 0;
    color: var(--er-foreground);
    font-family: var(--er-font-display, inherit);
    font-size: clamp(1.75rem, 5cqi, 2.25rem);
    font-weight: var(--er-weight-semibold);
    line-height: 1.15;
  }

  .er-changelog-description {
    margin: var(--er-space-2) 0 0;
    color: var(--er-muted-foreground);
    line-height: 1.6;
  }

  .er-changelog-feed {
    border-radius: var(--er-radius-sm);
    color: var(--er-foreground);
    font-size: 0.875rem;
    font-weight: var(--er-weight-medium);
    text-underline-offset: 0.2em;
  }

  .er-changelog-feed:focus-visible {
    outline: 2px solid var(--er-ring);
    outline-offset: 2px;
  }

  .er-changelog-list {
    display: grid;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .er-changelog-release {
    display: grid;
    gap: var(--er-space-1);
    scroll-margin-top: 1rem;
  }

  .er-changelog-when {
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
  }

  /* The line runs down the left of each release's changes, with a dot at its version. */
  .er-changelog-body {
    position: relative;
    display: grid;
    gap: calc(var(--er-space-unit) * 2.5);
    padding: 0 0 calc(var(--er-space-unit) * 9) var(--er-space-6);
    border-left: 1px solid var(--er-border);
  }

  .er-changelog-release:last-child .er-changelog-body {
    padding-bottom: var(--er-space-2);
  }

  .er-changelog-body::before {
    content: '';
    position: absolute;
    top: 0.5rem;
    left: -0.3125rem;
    width: 0.5625rem;
    height: 0.5625rem;
    border-radius: 50%;
    background: var(--er-foreground);
    box-shadow: 0 0 0 3px var(--er-background);
  }

  .er-changelog-version {
    margin: 0;
    color: var(--er-foreground);
    font-size: 1.25rem;
    font-weight: var(--er-weight-semibold);
    font-variant-numeric: tabular-nums;
  }

  .er-changelog-summary {
    margin: 0;
    color: var(--er-foreground);
    line-height: 1.6;
  }

  .er-changelog-changes {
    display: grid;
    gap: var(--er-space-2);
    margin: 0;
    padding: 0;
    color: var(--er-foreground);
    font-size: 0.9375rem;
    line-height: 1.5;
    list-style: none;
  }

  .er-changelog-changes li {
    display: flex;
    align-items: baseline;
    gap: calc(var(--er-space-unit) * 2.5);
  }

  .er-changelog-kind {
    flex-shrink: 0;
    min-width: 5.25rem;
    padding: 0.0625rem var(--er-space-2);
    border: 1px solid var(--er-border);
    border-radius: 999px;
    color: var(--er-foreground);
    font-size: 0.75rem;
    font-weight: var(--er-weight-medium);
    text-align: center;
  }

  .er-changelog-changes li[data-kind='new'] .er-changelog-kind {
    border-color: transparent;
    background: var(--er-primary);
    color: var(--er-primary-foreground);
  }

  .er-changelog-changes li[data-kind='fixed'] .er-changelog-kind {
    background: var(--er-muted);
  }

  .er-changelog-none {
    margin: 0;
    color: var(--er-muted-foreground);
  }

  .er-changelog-sr {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* Wide: the date in a column of its own on the left. */
  @container (min-width: 40rem) {
    .er-changelog-release {
      grid-template-columns: 9rem 1fr;
      gap: var(--er-space-6);
    }

    .er-changelog-when {
      padding-top: var(--er-space-1);
      text-align: right;
    }
  }
}
</style>
