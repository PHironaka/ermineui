<script setup lang="ts">
import { computed, nextTick, ref, useId } from 'vue'
import { Button } from '../../ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '../../ui/dialog'
import { SegmentedControl, SegmentedControlItem } from '../../ui/segmented-control'
import { SitePreview } from '../../ui/site-preview'
import { ToggleGroup, ToggleGroupItem } from '../../ui/toggle-group'
import { sampleGallery, type GalleryItem } from './sample-data'

const props = withDefaults(
  defineProps<{
    title?: string
    description?: string
    items?: GalleryItem[]
    /** The browser size each site is shown at before it is scaled down. Match it to the size of your screenshots. */
    viewportWidth?: number
    viewportHeight?: number
    /** Show the tag switcher. It lists the tags the items have. */
    filters?: boolean
    titleAs?: 'h1' | 'h2' | 'h3'
  }>(),
  {
    title: 'Gallery',
    description: 'Sites made by people we admire, as they look in a desktop browser.',
    items: () => sampleGallery,
    viewportWidth: 1440,
    viewportHeight: 900,
    filters: true,
    titleAs: 'h2',
  },
)

/** The tag on show, or 'all'. */
const tag = defineModel<string>('tag', { default: 'all' })
/** How many cards sit side by side on a wide screen. Fewer fit on narrower ones. */
const columns = defineModel<'2' | '3' | '4'>('columns', { default: '3' })

const id = useId()
const root = ref<HTMLElement | null>(null)
const level = computed(() => `h${Number(props.titleAs.slice(1)) + 1}`)
const tags = computed(() => [...new Set(props.items.flatMap((item) => item.tags ?? []))].sort((a, b) => a.localeCompare(b)))
const shown = computed(() => (tag.value === 'all' ? props.items : props.items.filter((item) => item.tags?.includes(tag.value))))
const alt = (item: GalleryItem) => item.alt ?? `${item.title}, home page`

// The larger view: one site at a time, with buttons and arrow keys for the next and previous.
const open = ref(false)
const index = ref(0)
const current = computed(() => shown.value[index.value])
function view(item: GalleryItem) {
  index.value = shown.value.indexOf(item)
  open.value = true
}
function step(by: number) {
  const count = shown.value.length
  if (count) index.value = (index.value + by + count) % count
}
function onKeydown(event: KeyboardEvent) {
  if ((event.target as HTMLElement).closest('input, textarea, iframe')) return
  if (event.key === 'ArrowRight') step(1)
  else if (event.key === 'ArrowLeft') step(-1)
  else return
  event.preventDefault()
}
// Closing hands focus back to the card that is on show now, which may not be the one first opened.
async function onOpenChange(next: boolean) {
  open.value = next
  if (next) return
  await nextTick()
  root.value?.querySelector<HTMLElement>(`[data-item="${current.value?.id}"]`)?.focus()
}
</script>

<template>
  <section ref="root" class="er-gallery" :aria-labelledby="`${id}-title`">
    <header class="er-gallery-head">
      <div class="er-gallery-intro">
        <component :is="titleAs" :id="`${id}-title`" class="er-gallery-title">{{ title }}</component>
        <p v-if="description" class="er-gallery-description">{{ description }}</p>
      </div>
      <SegmentedControl v-model="columns" label="Cards per row" size="sm" class="er-gallery-density">
        <SegmentedControlItem value="2">2</SegmentedControlItem>
        <SegmentedControlItem value="3">3</SegmentedControlItem>
        <SegmentedControlItem value="4">4</SegmentedControlItem>
      </SegmentedControl>
    </header>

    <div v-if="filters && tags.length > 1" class="er-gallery-filter">
      <ToggleGroup v-model="tag" size="sm" aria-label="Show">
        <ToggleGroupItem value="all">All</ToggleGroupItem>
        <ToggleGroupItem v-for="name in tags" :key="name" :value="name">{{ name }}</ToggleGroupItem>
      </ToggleGroup>
    </div>
    <p class="er-gallery-count" role="status">{{ shown.length }} {{ shown.length === 1 ? 'site' : 'sites' }}<template v-if="tag !== 'all'"> tagged {{ tag }}</template></p>

    <ul class="er-gallery-grid" :data-columns="columns">
      <li v-for="item in shown" :key="item.id" class="er-gallery-card">
        <button type="button" class="er-gallery-view" :data-item="item.id" :aria-label="`View ${item.title} larger`" @click="view(item)">
          <SitePreview :image="item.image" :src="item.image ? undefined : item.src" :title="alt(item)" :viewport-width="viewportWidth" :viewport-height="viewportHeight" />
        </button>
        <div class="er-gallery-caption">
          <component :is="level" class="er-gallery-name">
            <a :href="item.href" target="_blank" rel="noopener noreferrer">{{ item.title }}<span class="er-gallery-hidden"> (opens in a new tab)</span></a>
          </component>
          <p v-if="item.by" class="er-gallery-by">{{ item.by }}</p>
        </div>
        <ul v-if="item.tags?.length" class="er-gallery-tags" :aria-label="`Tags for ${item.title}`">
          <li v-for="name in item.tags" :key="name">{{ name }}</li>
        </ul>
      </li>
    </ul>
    <p v-if="!shown.length" class="er-gallery-empty">Nothing tagged {{ tag }} yet.</p>

    <Dialog :open="open" @update:open="onOpenChange">
      <DialogContent class="er-gallery-dialog" @keydown="onKeydown">
        <template v-if="current">
          <div class="er-gallery-dialog-head">
            <div>
              <DialogTitle>{{ current.title }}</DialogTitle>
              <DialogDescription>
                <template v-if="current.by">By {{ current.by }} · </template>{{ index + 1 }} of {{ shown.length }}
              </DialogDescription>
            </div>
            <Button as="a" variant="outline" size="sm" :href="current.href" target="_blank" rel="noopener noreferrer">
              Visit site<span class="er-gallery-hidden"> (opens in a new tab)</span>
            </Button>
          </div>
          <SitePreview
            :key="current.id"
            :image="current.image"
            :src="current.image ? undefined : current.src"
            :title="alt(current)"
            :viewport-width="viewportWidth"
            :viewport-height="viewportHeight"
            :interactive="!current.image"
            loading="eager"
          />
          <div v-if="shown.length > 1" class="er-gallery-dialog-nav">
            <Button variant="outline" @click="step(-1)">Previous</Button>
            <Button variant="outline" @click="step(1)">Next</Button>
          </div>
        </template>
      </DialogContent>
    </Dialog>
  </section>
</template>

<style>
@layer components {
  .er-gallery {
    display: grid;
    gap: var(--er-space-6);
    width: 100%;
    min-width: 0;
  }

  .er-gallery-head {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: space-between;
    gap: var(--er-space-4);
  }

  .er-gallery-intro {
    display: grid;
    gap: var(--er-space-2);
  }

  .er-gallery-title {
    margin: 0;
    font-family: var(--er-font-display);
    font-size: clamp(1.5rem, 1.2rem + 1.2vw, 2.25rem);
    font-weight: var(--er-weight-display);
    letter-spacing: var(--er-tracking-heading);
    line-height: 1.15;
  }

  .er-gallery-description {
    margin: 0;
    color: var(--er-muted-foreground);
  }

  .er-gallery-filter {
    overflow-x: auto;
    padding: 2px;
  }

  .er-gallery-count {
    margin: calc(var(--er-space-4) * -1) 0 0;
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
  }

  /* The chosen number of columns on a wide screen; each card keeps a sensible least width, so fewer fit when narrow. */
  .er-gallery-grid {
    --er-gallery-min: calc(var(--er-space-unit) * 56);
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(max(var(--er-gallery-min), calc((100% - (var(--er-gallery-columns) - 1) * var(--er-space-6)) / var(--er-gallery-columns))), 1fr));
    gap: var(--er-space-8) var(--er-space-6);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .er-gallery-grid[data-columns='2'] {
    --er-gallery-columns: 2;
  }

  .er-gallery-grid[data-columns='3'] {
    --er-gallery-columns: 3;
  }

  .er-gallery-grid[data-columns='4'] {
    --er-gallery-columns: 4;
    --er-gallery-min: calc(var(--er-space-unit) * 44);
  }

  .er-gallery-card {
    display: grid;
    align-content: start;
    gap: var(--er-space-3);
    min-width: 0;
  }

  .er-gallery-view {
    display: block;
    padding: 0;
    overflow: hidden;
    border: 1px solid var(--er-border);
    border-radius: var(--er-radius-md);
    background: var(--er-muted);
    cursor: zoom-in;
    transition:
      box-shadow var(--er-duration) var(--er-ease),
      translate var(--er-duration) var(--er-ease);
  }

  .er-gallery-view:hover {
    box-shadow: var(--er-shadow-md);
    translate: 0 -2px;
  }

  .er-gallery-view:focus-visible {
    outline: 2px solid var(--er-ring);
    outline-offset: 2px;
  }

  .er-gallery-caption {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 0 var(--er-space-3);
  }

  .er-gallery-name {
    margin: 0;
    font-size: 1rem;
    font-weight: var(--er-weight-semibold);
  }

  .er-gallery-name a {
    border-radius: var(--er-radius-sm);
    color: inherit;
    text-decoration: none;
  }

  .er-gallery-name a:hover {
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }

  .er-gallery-name a:focus-visible {
    outline: 2px solid var(--er-ring);
    outline-offset: 2px;
  }

  .er-gallery-by {
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
  }

  .er-gallery-tags {
    display: flex;
    flex-wrap: wrap;
    gap: var(--er-space-1);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .er-gallery-tags li {
    padding: 0 var(--er-space-2);
    border: 1px solid var(--er-border);
    border-radius: var(--er-radius-pill);
    color: var(--er-muted-foreground);
    font-size: 0.75rem;
    line-height: 1.6;
  }

  .er-gallery-empty {
    margin: 0;
    color: var(--er-muted-foreground);
  }

  .er-dialog-content.er-gallery-dialog {
    display: grid;
    gap: var(--er-space-4);
    width: min(calc(100vw - var(--er-space-8)), 72rem);
    max-width: none;
  }

  .er-gallery-dialog-head {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--er-space-3);
    padding-right: var(--er-space-10);
  }

  .er-gallery-dialog .er-site-preview {
    border-radius: var(--er-radius-md);
  }

  .er-gallery-dialog-nav {
    display: flex;
    justify-content: space-between;
  }

  .er-gallery-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
}
</style>
