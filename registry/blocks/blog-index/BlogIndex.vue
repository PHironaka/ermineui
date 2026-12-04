<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from 'vue'
import { Avatar } from '../../ui/avatar'
import { Pagination } from '../../ui/pagination'
import { ToggleGroup, ToggleGroupItem } from '../../ui/toggle-group'
import { sampleBlogIndexPosts, type BlogIndexPost } from './sample-data'

const props = withDefaults(
  defineProps<{
    title?: string
    description?: string
    posts?: BlogIndexPost[]
    /** Posts per page, not counting the featured one. */
    pageSize?: number
    /** Show the category switcher. It lists the categories the posts have. */
    categories?: boolean
    locale?: string
    /** Heading level of the page title; each post's title is one level below. */
    titleAs?: 'h1' | 'h2' | 'h3'
  }>(),
  {
    title: 'Blog',
    description: 'Product news, engineering write-ups and stories from the people who use what we make.',
    posts: () => sampleBlogIndexPosts,
    pageSize: 6,
    categories: true,
    locale: 'en-US',
    titleAs: 'h1',
  },
)

/** The category on show, or 'all'. */
const category = defineModel<string>('category', { default: 'all' })
/** The page on show, starting at 1. */
const page = defineModel<number>('page', { default: 1 })

const id = useId()
const root = ref<HTMLElement | null>(null)
const level = computed(() => `h${Number(props.titleAs.slice(1)) + 1}`)

const sorted = computed(() => [...props.posts].sort((a, b) => b.published.localeCompare(a.published)))
const categoryList = computed(() => [...new Set(sorted.value.map((post) => post.category).filter((name): name is string => !!name))])
const inCategory = computed(() => (category.value === 'all' ? sorted.value : sorted.value.filter((post) => post.category === category.value)))
/** The newest featured post leads the first page of "all"; it is not repeated in the grid. */
const featured = computed(() => (category.value === 'all' ? sorted.value.find((post) => post.featured) : undefined))
const rest = computed(() => inCategory.value.filter((post) => post !== featured.value))
const pageCount = computed(() => Math.max(1, Math.ceil(rest.value.length / props.pageSize)))
const shown = computed(() => rest.value.slice((page.value - 1) * props.pageSize, page.value * props.pageSize))

watch(category, () => (page.value = 1))
// A new page starts at the top of the list, with focus there, so keyboard and screen-reader readers start reading it.
watch(page, async (next, previous) => {
  if (next === previous) return
  await nextTick()
  const list = root.value?.querySelector<HTMLElement>('.er-blog-index-grid')
  list?.focus({ preventScroll: true })
  list?.scrollIntoView({ block: 'start', behavior: 'smooth' })
})

const date = (value: string) => new Intl.DateTimeFormat(props.locale, { dateStyle: 'medium' }).format(new Date(value))
const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
const summary = computed(() => {
  const count = inCategory.value.length
  const where = category.value === 'all' ? '' : ` in ${category.value}`
  return `${count} ${count === 1 ? 'post' : 'posts'}${where}${pageCount.value > 1 ? `, page ${page.value} of ${pageCount.value}` : ''}`
})
</script>

<template>
  <section ref="root" class="er-blog-index" :aria-labelledby="`${id}-title`">
    <header class="er-blog-index-head">
      <component :is="titleAs" :id="`${id}-title`" class="er-blog-index-title">{{ title }}</component>
      <p v-if="description" class="er-blog-index-description">{{ description }}</p>
    </header>

    <div v-if="categories && categoryList.length > 1" class="er-blog-index-filter">
      <ToggleGroup v-model="category" aria-label="Category">
        <ToggleGroupItem value="all">All</ToggleGroupItem>
        <ToggleGroupItem v-for="name in categoryList" :key="name" :value="name">{{ name }}</ToggleGroupItem>
      </ToggleGroup>
    </div>
    <p class="er-blog-index-summary" role="status">{{ summary }}</p>

    <article v-if="featured && page === 1" class="er-blog-index-card" data-featured>
      <img v-if="featured.cover" class="er-blog-index-cover" :src="featured.cover.src" :alt="featured.cover.alt" />
      <div class="er-blog-index-text">
        <p v-if="featured.category" class="er-blog-index-category">{{ featured.category }} · Featured</p>
        <component :is="level" class="er-blog-index-post-title">
          <a :href="featured.href">{{ featured.title }}</a>
        </component>
        <p v-if="featured.excerpt" class="er-blog-index-excerpt">{{ featured.excerpt }}</p>
        <p class="er-blog-index-byline">
          <template v-if="featured.author">
            <Avatar :src="featured.author.avatar" size="sm">{{ initials(featured.author.name) }}</Avatar>
            <span>{{ featured.author.name }}</span>
            <span aria-hidden="true">·</span>
          </template>
          <time :datetime="featured.published">{{ date(featured.published) }}</time>
          <template v-if="featured.minutes"><span aria-hidden="true">·</span><span>{{ featured.minutes }} min read</span></template>
        </p>
      </div>
    </article>

    <ul v-if="shown.length" class="er-blog-index-grid" tabindex="-1" :aria-label="category === 'all' ? 'Posts' : `${category} posts`">
      <li v-for="post in shown" :key="post.href">
        <article class="er-blog-index-card">
          <img v-if="post.cover" class="er-blog-index-cover" :src="post.cover.src" :alt="post.cover.alt" loading="lazy" />
          <div class="er-blog-index-text">
            <p v-if="post.category" class="er-blog-index-category">{{ post.category }}</p>
            <component :is="level" class="er-blog-index-post-title">
              <a :href="post.href">{{ post.title }}</a>
            </component>
            <p v-if="post.excerpt" class="er-blog-index-excerpt">{{ post.excerpt }}</p>
            <p class="er-blog-index-byline">
              <template v-if="post.author">
                <span>{{ post.author.name }}</span>
                <span aria-hidden="true">·</span>
              </template>
              <time :datetime="post.published">{{ date(post.published) }}</time>
              <template v-if="post.minutes"><span aria-hidden="true">·</span><span>{{ post.minutes }} min read</span></template>
            </p>
          </div>
        </article>
      </li>
    </ul>
    <p v-else-if="!featured" class="er-blog-index-empty">No posts here yet.</p>

    <Pagination v-if="pageCount > 1" v-model="page" class="er-blog-index-pages" :page-count="pageCount" label="Blog pages" />
  </section>
</template>

<style>
@layer components {
  .er-blog-index {
    display: grid;
    gap: var(--er-space-8);
    width: 100%;
    max-width: var(--er-container-lg);
  }

  .er-blog-index-head {
    display: grid;
    gap: var(--er-space-3);
    max-width: 40rem;
  }

  .er-blog-index-title {
    margin: 0;
    font-family: var(--er-font-display);
    font-size: clamp(2rem, 1.5rem + 2vw, 3rem);
    font-weight: var(--er-weight-display);
    letter-spacing: var(--er-tracking-heading);
    line-height: 1.1;
  }

  .er-blog-index-description {
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 1.0625rem;
    line-height: 1.6;
  }

  .er-blog-index-filter {
    overflow-x: auto;
    padding: 2px;
  }

  .er-blog-index-summary {
    margin: calc(var(--er-space-6) * -1) 0 0;
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
  }

  .er-blog-index-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, calc(var(--er-space-unit) * 72)), 1fr));
    gap: var(--er-space-8) var(--er-space-6);
    margin: 0;
    padding: 0;
    list-style: none;
    scroll-margin-top: var(--er-space-6);
  }

  .er-blog-index-grid:focus {
    outline: none;
  }

  .er-blog-index-card {
    position: relative;
    display: grid;
    align-content: start;
    gap: var(--er-space-4);
  }

  .er-blog-index-card[data-featured] {
    grid-template-columns: repeat(auto-fit, minmax(min(100%, calc(var(--er-space-unit) * 80)), 1fr));
    align-items: center;
    gap: var(--er-space-8);
  }

  .er-blog-index-cover {
    display: block;
    width: 100%;
    aspect-ratio: 16 / 9;
    border-radius: var(--er-radius-lg);
    background: var(--er-muted);
    object-fit: cover;
  }

  .er-blog-index-text {
    display: grid;
    gap: var(--er-space-2);
  }

  .er-blog-index-category {
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 0.8125rem;
    font-weight: var(--er-weight-medium);
  }

  .er-blog-index-post-title {
    margin: 0;
    font-family: var(--er-font-display);
    font-size: 1.25rem;
    font-weight: var(--er-weight-heading);
    letter-spacing: var(--er-tracking-heading);
    line-height: 1.25;
  }

  [data-featured] .er-blog-index-post-title {
    font-size: clamp(1.5rem, 1.2rem + 1.2vw, 2.25rem);
  }

  /* The title's link covers the whole card, so the picture can be pressed too. */
  .er-blog-index-post-title a {
    color: inherit;
    text-decoration: none;
  }

  .er-blog-index-post-title a::after {
    position: absolute;
    inset: 0;
    border-radius: var(--er-radius-lg);
    content: '';
  }

  .er-blog-index-post-title a:hover {
    text-decoration: underline;
    text-underline-offset: 0.15em;
  }

  .er-blog-index-post-title a:focus-visible {
    outline: none;
  }

  .er-blog-index-post-title a:focus-visible::after {
    outline: 2px solid var(--er-ring);
    outline-offset: var(--er-space-2);
  }

  .er-blog-index-excerpt {
    margin: 0;
    color: var(--er-muted-foreground);
    line-height: 1.6;
  }

  .er-blog-index-byline {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--er-space-2);
    margin: var(--er-space-1) 0 0;
    color: var(--er-muted-foreground);
    font-size: 0.8125rem;
  }

  .er-blog-index-empty {
    margin: 0;
    color: var(--er-muted-foreground);
  }

  .er-blog-index .er-blog-index-pages {
    justify-self: center;
  }
}
</style>
