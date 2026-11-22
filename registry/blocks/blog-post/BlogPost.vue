<script setup lang="ts">
import { computed, onMounted, ref, useId } from 'vue'
import { Avatar } from '../../ui/avatar'
import { RelativeTime } from '../../ui/relative-time'
import { ShareButton } from '../../ui/share-button'
import { Prose } from '../../ui/typography'
import { sampleBlogCover, sampleBlogPost, type BlogAuthor, type BlogImage, type BlogLink } from './sample-data'

const props = withDefaults(
  defineProps<{
    /** A link above the title to the post's section. `null` leaves it out. */
    category?: BlogLink | null
    title?: string
    /** The standfirst: a sentence or two under the title. An empty string leaves it out. */
    description?: string
    /** When it was published: a Date, or an ISO date. */
    published?: string | Date
    author?: BlogAuthor | null
    /** `null` for no cover picture. */
    cover?: BlogImage | null
    tags?: BlogLink[]
    /** Posts to read next, after the author box. An empty list leaves them out. */
    related?: BlogLink[]
    /** Minutes to read. Worked out from the text when left out. */
    minutes?: number
    /** Show a share button after the post. */
    share?: boolean
    locale?: string
    /** Heading level of the title; "Read next" and the author's name are one level below. */
    titleAs?: 'h1' | 'h2' | 'h3' | 'h4'
  }>(),
  {
    category: () => sampleBlogPost.category,
    title: sampleBlogPost.title,
    description: sampleBlogPost.description,
    published: sampleBlogPost.published,
    author: () => sampleBlogPost.author,
    cover: () => sampleBlogCover,
    tags: () => sampleBlogPost.tags,
    related: () => sampleBlogPost.related,
    minutes: undefined,
    share: true,
    locale: 'en-US',
    titleAs: 'h1',
  },
)

defineSlots<{
  /** The post, as HTML. Its headings should start one level below the title, as "Read next" does. */
  default?: () => unknown
}>()

const id = useId()
const body = ref<HTMLElement | null>(null)
const counted = ref<number>()
const level = computed(() => `h${Math.min(Number(props.titleAs.slice(1)) + 1, 6)}`)
// About 230 words a minute. Counted from the rendered text once mounted, so it needs no prop.
onMounted(() => {
  const words = body.value?.textContent?.trim().split(/\s+/).length ?? 0
  counted.value = Math.max(1, Math.round(words / 230))
})
const reading = computed(() => props.minutes ?? counted.value)
const initials = computed(() =>
  (props.author?.name ?? '')
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase(),
)
</script>

<template>
  <article class="er-blog-post" :aria-labelledby="`${id}-title`">
    <header class="er-blog-post-head">
      <a v-if="category" class="er-blog-post-category" :href="category.href">{{ category.title }}</a>
      <component :is="titleAs" :id="`${id}-title`" class="er-blog-post-title">{{ title }}</component>
      <p v-if="description" class="er-blog-post-description">{{ description }}</p>
      <div class="er-blog-post-byline">
        <template v-if="author">
          <Avatar :src="author.avatar">{{ initials }}</Avatar>
          <span class="er-blog-post-byline-text">
            <span class="er-blog-post-author">{{ author.name }}<template v-if="author.role">, {{ author.role }}</template></span>
            <span class="er-blog-post-when">
              <RelativeTime v-if="published" :datetime="published" :locale="locale" :absolute-after="7" :date-style="{ dateStyle: 'long' }" />
              <template v-if="reading"> · {{ reading }} min read</template>
            </span>
          </span>
        </template>
      </div>
    </header>

    <figure v-if="cover" class="er-blog-post-cover">
      <img :src="cover.src" :alt="cover.alt" decoding="async" />
      <figcaption v-if="cover.caption">{{ cover.caption }}</figcaption>
    </figure>

    <div ref="body" class="er-blog-post-body">
      <Prose fluid="container">
        <slot>
          <p>
            Every deploy we have ever built is still there. So when a release goes wrong, the old one is sitting right next to it, ready.
            And yet, until this spring, a rollback took four minutes, and four minutes is a long time when checkout is down.
          </p>
          <component :is="level">Where the time went</component>
          <p>
            A rollback was treated as a new deploy of old code. It went through the same queue, the same checks and the same cache warming
            as any other. Each step was sensible on its own. Together they meant waiting behind everyone else's pushes.
          </p>
          <blockquote><p>The fastest rollback is the one that does not build anything.</p></blockquote>
          <component :is="level">Moving a pointer</component>
          <p>
            Now each site has a pointer to the deploy it serves, and a rollback moves the pointer. The edge picks up the change within a
            second. Nothing is rebuilt, nothing is queued, and the newer deploys are still there if you change your mind.
          </p>
          <component :is="level">What is next</component>
          <p>We are bringing the same idea to environment variables, so a bad config change can be undone as quickly as bad code.</p>
        </slot>
      </Prose>
    </div>

    <footer class="er-blog-post-foot">
      <ul v-if="tags.length" class="er-blog-post-tags" aria-label="Tags">
        <li v-for="tag in tags" :key="tag.href"><a :href="tag.href">{{ tag.title }}</a></li>
      </ul>
      <ShareButton v-if="share" :title="title" :text="description" size="sm">Share this post</ShareButton>

      <section v-if="author && author.bio" class="er-blog-post-author-box" :aria-labelledby="`${id}-author`">
        <Avatar :src="author.avatar" size="lg">{{ initials }}</Avatar>
        <div>
          <component :is="level" :id="`${id}-author`" class="er-blog-post-author-name">
            <a v-if="author.href" :href="author.href">{{ author.name }}</a>
            <template v-else>{{ author.name }}</template>
          </component>
          <p>{{ author.bio }}</p>
        </div>
      </section>

      <section v-if="related.length" class="er-blog-post-related" :aria-labelledby="`${id}-related`">
        <component :is="level" :id="`${id}-related`" class="er-blog-post-related-title">Read next</component>
        <ul>
          <li v-for="post in related" :key="post.href">
            <a :href="post.href">
              <strong>{{ post.title }}</strong>
              <span v-if="post.description">{{ post.description }}</span>
            </a>
          </li>
        </ul>
      </section>
    </footer>
  </article>
</template>

<style>
@layer components {
  .er-blog-post {
    container-type: inline-size;
    display: grid;
    gap: var(--er-space-8);
    /* A size container takes no width from its content, so centred with auto margins it would shrink to nothing. */
    width: 100%;
    max-width: 46rem;
    margin-inline: auto;
  }

  .er-blog-post-head {
    display: grid;
    justify-items: start;
    gap: calc(var(--er-space-unit) * 3.5);
  }

  .er-blog-post a {
    border-radius: var(--er-radius-sm);
  }

  .er-blog-post a:focus-visible {
    outline: 2px solid var(--er-ring);
    outline-offset: 2px;
  }

  .er-blog-post-category {
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
    font-weight: var(--er-weight-medium);
    text-decoration: none;
  }

  .er-blog-post-category:hover {
    color: var(--er-foreground);
  }

  .er-blog-post-title {
    margin: 0;
    color: var(--er-foreground);
    font-family: var(--er-font-display, inherit);
    font-size: clamp(2rem, 6cqi, 3rem);
    font-weight: var(--er-weight-semibold);
    line-height: 1.1;
    text-wrap: balance;
  }

  .er-blog-post-description {
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 1.1875rem;
    line-height: 1.55;
    text-wrap: pretty;
  }

  .er-blog-post-byline {
    display: flex;
    align-items: center;
    gap: var(--er-space-3);
    margin-top: var(--er-space-2);
  }

  .er-blog-post-byline-text {
    display: grid;
    font-size: 0.875rem;
  }

  .er-blog-post-author {
    color: var(--er-foreground);
    font-weight: var(--er-weight-medium);
  }

  .er-blog-post-when {
    color: var(--er-muted-foreground);
  }

  .er-blog-post-cover {
    margin: 0;
  }

  .er-blog-post-cover img {
    display: block;
    width: 100%;
    aspect-ratio: 21 / 9;
    border-radius: var(--er-radius-lg);
    object-fit: cover;
  }

  .er-blog-post-cover figcaption {
    margin-top: calc(var(--er-space-unit) * 2.5);
    color: var(--er-muted-foreground);
    font-size: 0.8125rem;
  }

  .er-blog-post-foot {
    display: grid;
    justify-items: start;
    gap: var(--er-space-6);
    padding-top: var(--er-space-6);
    border-top: 1px solid var(--er-border);
  }

  .er-blog-post-tags {
    display: flex;
    flex-wrap: wrap;
    gap: var(--er-space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .er-blog-post-tags a {
    display: inline-block;
    padding: var(--er-space-1) var(--er-space-3);
    border: 1px solid var(--er-border);
    border-radius: 999px;
    color: var(--er-foreground);
    font-size: 0.8125rem;
    text-decoration: none;
  }

  .er-blog-post-tags a:hover {
    background: var(--er-muted);
  }

  .er-blog-post-author-box {
    display: flex;
    align-items: flex-start;
    gap: var(--er-space-4);
    width: 100%;
    padding: var(--er-space-5);
    border-radius: var(--er-radius-lg);
    background: var(--er-muted);
  }

  .er-blog-post-author-name {
    margin: 0 0 var(--er-space-1);
    color: var(--er-foreground);
    font-size: 1rem;
    font-weight: var(--er-weight-semibold);
  }

  .er-blog-post-author-name a {
    color: inherit;
    text-decoration: none;
  }

  .er-blog-post-author-name a:hover {
    text-decoration: underline;
  }

  .er-blog-post-author-box p {
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 0.9375rem;
    line-height: 1.55;
  }

  .er-blog-post-related {
    display: grid;
    gap: var(--er-space-3);
    width: 100%;
  }

  .er-blog-post-related-title {
    margin: 0;
    color: var(--er-foreground);
    font-size: 1rem;
    font-weight: var(--er-weight-semibold);
  }

  .er-blog-post-related ul {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
    gap: var(--er-space-3);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .er-blog-post-related a {
    display: grid;
    gap: var(--er-space-1);
    height: 100%;
    padding: var(--er-space-4);
    border: 1px solid var(--er-border);
    border-radius: var(--er-radius-md);
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
    line-height: 1.5;
    text-decoration: none;
  }

  .er-blog-post-related a:hover {
    border-color: var(--er-foreground);
  }

  .er-blog-post-related strong {
    color: var(--er-foreground);
    font-weight: var(--er-weight-semibold);
  }
}
</style>
