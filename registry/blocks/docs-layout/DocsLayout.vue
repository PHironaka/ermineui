<script setup lang="ts">
import { computed, onMounted, ref, useId } from 'vue'
import { Breadcrumb, BreadcrumbItem } from '../../ui/breadcrumb'
import { Prose } from '../../ui/typography'
import { TableOfContents } from '../../ui/table-of-contents'
import { sampleDocsNav, type DocsLink, type DocsSection } from './sample-data'

const props = withDefaults(
  defineProps<{
    nav?: DocsSection[]
    /** The `href` of this page: marked in the side links, and used for the breadcrumb and previous and next. */
    current?: string
    /** The page title, an h1. */
    title?: string
    /** A sentence under the title. An empty string leaves it out. */
    description?: string
    /** The link to the docs' first page, at the start of the breadcrumb. `null` leaves the breadcrumb out. */
    home?: DocsLink | null
    /** Show "On this page", collected from the article's two heading levels below the title. */
    toc?: boolean
    /** The element that scrolls, if not the page: an element or a selector. Passed to the table of contents. */
    scrollRoot?: HTMLElement | string
    /** Space taken by a sticky header, in px, so "On this page" marks a heading as reached below it. */
    offset?: number
    /** Accessible name of the side navigation. */
    label?: string
    /** Heading level of the title. The article's own headings should start one below it. */
    titleAs?: 'h1' | 'h2' | 'h3' | 'h4'
    /** Accessible names of the breadcrumb and of "On this page", which is also its title. */
    breadcrumbLabel?: string
    tocLabel?: string
  }>(),
  {
    nav: () => sampleDocsNav,
    current: '#deploy-a-site',
    title: 'Deploy a site',
    description: 'Put a project online from your computer or from a Git repository, and keep it up to date.',
    home: () => ({ label: 'Docs', href: '#introduction' }),
    toc: true,
    offset: 0,
    label: 'Documentation',
    titleAs: 'h1',
    breadcrumbLabel: 'Breadcrumb',
    tocLabel: 'On this page',
  },
)

defineSlots<{
  /** The article, as HTML. Its headings start one level below the title (h2 and h3 by default); "On this page" lists those two levels, giving ids to headings without one. */
  default?: () => unknown
}>()

const id = useId()
// The article's sections are one level below the title, and their subsections one more.
const section = computed(() => `h${Number(props.titleAs.slice(1)) + 1}`)
const subsection = computed(() => `h${Number(props.titleAs.slice(1)) + 2}`)
const flat = computed(() => props.nav.flatMap((section) => section.links.map((link) => ({ ...link, section: section.title }))))
const index = computed(() => flat.value.findIndex((link) => link.href === props.current))
const here = computed(() => flat.value[index.value])
const previous = computed(() => (index.value > 0 ? flat.value[index.value - 1] : undefined))
const next = computed(() => (index.value >= 0 ? flat.value[index.value + 1] : undefined))
// The headings are collected from the article's body, not its header, so the page title is not
// listed. An attribute selector finds it whatever characters the id has.
const article = computed(() => `[data-er-docs-body="${id}"]`)

// The menu starts open, which is what a server renders and what a wide layout needs. On a narrow
// one, where it sits above the article, it is folded away once the page is running.
const root = ref<HTMLElement | null>(null)
const side = ref<HTMLDetailsElement | null>(null)
onMounted(() => {
  if (side.value && root.value && root.value.clientWidth < 768) side.value.open = false
})
</script>

<template>
  <div ref="root" class="er-docs" :data-toc="toc || undefined">
    <!-- A native disclosure: on a narrow screen the links fold away behind it; on a wide one it is always open. -->
    <details ref="side" class="er-docs-side" open>
      <summary class="er-docs-summary">Menu<span v-if="here">: {{ here.label }}</span></summary>
      <nav class="er-docs-nav" :aria-label="label">
        <div v-for="section in nav" :key="section.title" class="er-docs-section">
          <p :id="`${id}-${section.title}`" class="er-docs-section-title">{{ section.title }}</p>
          <ul :aria-labelledby="`${id}-${section.title}`">
            <li v-for="link in section.links" :key="link.href">
              <a :href="link.href" :aria-current="link.href === current ? 'page' : undefined">{{ link.label }}</a>
            </li>
          </ul>
        </div>
      </nav>
    </details>

    <!-- Not <main>: the block sits inside your page, which has its own. -->
    <div class="er-docs-main">
      <Breadcrumb v-if="home && here" class="er-docs-breadcrumb" :label="breadcrumbLabel">
        <BreadcrumbItem :href="home.href">{{ home.label }}</BreadcrumbItem>
        <BreadcrumbItem>{{ here.section }}</BreadcrumbItem>
        <BreadcrumbItem current>{{ here.label }}</BreadcrumbItem>
      </Breadcrumb>

      <article class="er-docs-article" :aria-labelledby="`${id}-title`">
        <header class="er-docs-head">
          <component :is="titleAs" :id="`${id}-title`" class="er-docs-title">{{ title }}</component>
          <p v-if="description" class="er-docs-description">{{ description }}</p>
        </header>
        <Prose fluid="container" :data-er-docs-body="id">
          <slot>
            <p>
              A deploy builds your project and puts the result online at its own address. Every deploy is kept, so you can go back to any of
              them later.
            </p>
            <component :is="section" id="from-your-computer">From your computer</component>
            <p>In the project's folder, run:</p>
            <pre><code>northwind deploy</code></pre>
            <p>The first time, you are asked which team the project belongs to. The address is printed when the deploy is live.</p>
            <component :is="subsection" id="choosing-a-folder">Choosing a folder</component>
            <p>
              If the built site is not in <code>dist</code>, pass the folder: <code>northwind deploy --dir public</code>. The choice is saved, so
              you only need to say it once.
            </p>
            <component :is="section" id="from-git">From a Git repository</component>
            <p>
              Connect the repository on the project's settings page. From then on, every push to the main branch is deployed, and every other
              branch gets a preview address of its own.
            </p>
            <component :is="subsection" id="build-settings">Build settings</component>
            <p>The build command and output folder are worked out from the project. Change them under Settings → Build if the guess is wrong.</p>
            <component :is="section" id="rolling-back">Rolling back</component>
            <p>
              Open Deploys, choose an earlier one and press <strong>Make live</strong>. It takes effect in seconds, and the newer deploys are kept
              in case you want to come back.
            </p>
          </slot>
        </Prose>
      </article>

      <nav v-if="previous || next" class="er-docs-pager" aria-label="Previous and next page">
        <a v-if="previous" :href="previous.href" class="er-docs-pager-link" data-direction="previous">
          <span>Previous</span>
          <strong>{{ previous.label }}</strong>
        </a>
        <a v-if="next" :href="next.href" class="er-docs-pager-link" data-direction="next">
          <span>Next</span>
          <strong>{{ next.label }}</strong>
        </a>
      </nav>
    </div>

    <aside v-if="toc" class="er-docs-toc">
      <TableOfContents :content="article" :headings="`${section}, ${subsection}`" :label="tocLabel" :scroll-root="scrollRoot" :offset="offset" />
    </aside>
  </div>
</template>

<style>
@layer components {
  .er-docs {
    container-type: inline-size;
    display: grid;
    gap: var(--er-space-6);
  }

  .er-docs-side {
    min-width: 0;
    border: 1px solid var(--er-border);
    border-radius: var(--er-radius-md);
  }

  .er-docs-summary {
    padding: calc(var(--er-space-unit) * 2.5) calc(var(--er-space-unit) * 3.5);
    border-radius: var(--er-radius-md);
    color: var(--er-foreground);
    font-size: 0.875rem;
    font-weight: var(--er-weight-medium);
    cursor: pointer;
  }

  .er-docs-summary:focus-visible {
    outline: 2px solid var(--er-ring);
    outline-offset: 2px;
  }

  .er-docs-nav {
    display: grid;
    gap: var(--er-space-5);
    padding: var(--er-space-2) var(--er-space-2) var(--er-space-4);
  }

  .er-docs-section-title {
    margin: 0 0 calc(var(--er-space-unit) * 1.5);
    padding: 0 var(--er-space-2);
    color: var(--er-foreground);
    font-size: 0.8125rem;
    font-weight: var(--er-weight-semibold);
  }

  .er-docs-nav ul {
    display: grid;
    gap: 0.0625rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .er-docs-nav a {
    display: block;
    padding: calc(var(--er-space-unit) * 1.5) var(--er-space-2);
    border-radius: var(--er-radius-sm);
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
    text-decoration: none;
  }

  .er-docs-nav a:hover {
    background: var(--er-muted);
    color: var(--er-foreground);
  }

  .er-docs-nav a[aria-current='page'] {
    background: var(--er-accent);
    color: var(--er-accent-foreground);
    font-weight: var(--er-weight-medium);
  }

  .er-docs-nav a:focus-visible,
  .er-docs-pager-link:focus-visible {
    outline: 2px solid var(--er-ring);
    outline-offset: -2px;
  }

  .er-docs-main {
    display: grid;
    align-content: start;
    gap: var(--er-space-5);
    min-width: 0;
  }

  .er-docs-head {
    display: grid;
    gap: var(--er-space-2);
    margin-bottom: var(--er-space-5);
  }

  .er-docs-title {
    margin: 0;
    color: var(--er-foreground);
    font-family: var(--er-font-display, inherit);
    font-size: clamp(1.75rem, 5cqi, 2.25rem);
    font-weight: var(--er-weight-semibold);
    line-height: 1.15;
  }

  .er-docs-description {
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 1.0625rem;
    line-height: 1.6;
  }

  .er-docs-pager {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
    gap: var(--er-space-3);
    padding-top: var(--er-space-6);
    border-top: 1px solid var(--er-border);
  }

  .er-docs-pager-link {
    display: grid;
    gap: 0.125rem;
    padding: calc(var(--er-space-unit) * 3.5) var(--er-space-4);
    border: 1px solid var(--er-border);
    border-radius: var(--er-radius-md);
    color: var(--er-muted-foreground);
    font-size: 0.8125rem;
    text-decoration: none;
  }

  .er-docs-pager-link:hover {
    border-color: var(--er-foreground);
  }

  .er-docs-pager-link[data-direction='next'] {
    grid-column: -2;
    text-align: right;
  }

  .er-docs-pager-link strong {
    color: var(--er-foreground);
    font-size: 0.9375rem;
    font-weight: var(--er-weight-medium);
  }

  .er-docs-toc {
    display: none;
  }

  /* Wide: the links down the side, always shown, whether the disclosure is open or not. */
  @container (min-width: 48rem) {
    .er-docs {
      grid-template-columns: 13rem minmax(0, 1fr);
      gap: var(--er-space-10);
    }

    .er-docs-side {
      align-self: start;
      position: sticky;
      top: 0;
      border: 0;
    }

    .er-docs-summary {
      display: none;
    }

    /* A closed <details> hides its content; a wide layout shows it anyway. */
    .er-docs-side::details-content {
      content-visibility: visible;
      display: contents;
    }

    .er-docs-nav {
      padding: 0;
    }
  }

  /* Wider: "On this page" on the right. */
  @container (min-width: 56rem) {
    .er-docs[data-toc] {
      grid-template-columns: 13rem minmax(0, 1fr) 12rem;
    }

    .er-docs-toc {
      display: block;
      align-self: start;
      position: sticky;
      top: 0;
    }
  }
}
</style>
