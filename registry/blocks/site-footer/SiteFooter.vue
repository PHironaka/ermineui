<script setup lang="ts">
import { computed, useId } from 'vue'
import {
  sampleFooterBrand,
  sampleFooterColumns,
  sampleFooterLegal,
  sampleFooterSocial,
  type FooterBrand,
  type FooterColumn,
  type FooterLink,
} from './sample-data'

const props = withDefaults(
  defineProps<{
    brand?: FooterBrand
    /** Columns of links, each under a heading. */
    columns?: FooterColumn[]
    /** Links to the company elsewhere. An empty list leaves the row out. */
    social?: FooterLink[]
    /** Links in the bottom row, beside the copyright. */
    legal?: FooterLink[]
    /** Who holds the copyright. Defaults to the brand's name. An empty string leaves the line out. */
    copyright?: string
    /** The year in the copyright line. Pass it when rendering on a server, so a cached page does not show last year. */
    year?: number
    /** Heading level of the column titles. */
    headingAs?: string
    /** Accessible name of the footer's navigation. */
    label?: string
  }>(),
  {
    brand: () => sampleFooterBrand,
    columns: () => sampleFooterColumns,
    social: () => sampleFooterSocial,
    legal: () => sampleFooterLegal,
    copyright: undefined,
    year: undefined,
    headingAs: 'h2',
    label: 'Footer',
  },
)

defineSlots<{
  /** Replaces the brand's name, e.g. with a logo. Keep the name in it as text or alt text. */
  logo?: () => unknown
  /** Something under the tagline: a newsletter form, an app store badge. */
  default?: () => unknown
  /** Replaces the social links, e.g. with icons. Give each an accessible name. */
  social?: () => unknown
}>()

const id = useId()
const holder = computed(() => props.copyright ?? props.brand.name)
const shownYear = computed(() => props.year ?? new Date().getFullYear())
</script>

<template>
  <footer class="er-site-footer">
    <div class="er-site-footer-inner">
      <div class="er-site-footer-top">
        <div class="er-site-footer-brand">
          <a class="er-site-footer-name" :href="brand.href">
            <slot name="logo">{{ brand.name }}</slot>
          </a>
          <p v-if="brand.tagline" class="er-site-footer-tagline">{{ brand.tagline }}</p>
          <slot />
        </div>

        <nav v-if="columns.length" class="er-site-footer-columns" :aria-label="label">
          <div v-for="(column, index) in columns" :key="column.title" class="er-site-footer-column">
            <component :is="headingAs" :id="`${id}-${index}`" class="er-site-footer-heading">{{ column.title }}</component>
            <ul :aria-labelledby="`${id}-${index}`">
              <li v-for="link in column.links" :key="link.label"><a :href="link.href">{{ link.label }}</a></li>
            </ul>
          </div>
        </nav>
      </div>

      <div class="er-site-footer-bottom">
        <p v-if="holder" class="er-site-footer-copyright">© {{ shownYear }} {{ holder }}</p>
        <ul v-if="legal.length" class="er-site-footer-row" aria-label="Legal">
          <li v-for="link in legal" :key="link.label"><a :href="link.href">{{ link.label }}</a></li>
        </ul>
        <div v-if="$slots.social || social.length" class="er-site-footer-social">
          <slot name="social">
            <ul class="er-site-footer-row" aria-label="Elsewhere">
              <li v-for="link in social" :key="link.label"><a :href="link.href">{{ link.label }}</a></li>
            </ul>
          </slot>
        </div>
      </div>
    </div>
  </footer>
</template>

<style>
@layer components {
  .er-site-footer {
    container-type: inline-size;
    border-top: 1px solid var(--er-border);
    background: var(--er-background);
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
  }

  .er-site-footer-inner {
    display: grid;
    gap: var(--er-space-10);
    max-width: 72rem;
    margin-inline: auto;
    padding: var(--er-space-12) var(--er-space-4) var(--er-space-8);
  }

  .er-site-footer-top {
    display: grid;
    gap: var(--er-space-10);
  }

  .er-site-footer-brand {
    display: grid;
    align-content: start;
    justify-items: start;
    gap: var(--er-space-3);
    max-width: 22rem;
  }

  .er-site-footer-name {
    color: var(--er-foreground);
    font-family: var(--er-font-display, inherit);
    font-size: 1.0625rem;
    font-weight: var(--er-weight-semibold);
    text-decoration: none;
  }

  .er-site-footer-tagline {
    margin: 0;
    line-height: 1.6;
  }

  .er-site-footer-columns {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
    gap: var(--er-space-8) var(--er-space-6);
  }

  .er-site-footer-heading {
    margin: 0 0 var(--er-space-3);
    color: var(--er-foreground);
    font-size: 0.875rem;
    font-weight: var(--er-weight-semibold);
  }

  .er-site-footer ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .er-site-footer-column ul {
    display: grid;
    gap: var(--er-space-2);
  }

  .er-site-footer a {
    border-radius: var(--er-radius-sm);
    color: inherit;
    text-decoration: none;
    transition: color var(--er-duration);
  }

  .er-site-footer a:hover {
    color: var(--er-foreground);
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }

  .er-site-footer a:focus-visible {
    outline: 2px solid var(--er-ring);
    outline-offset: 2px;
  }

  .er-site-footer .er-site-footer-name:hover {
    text-decoration: none;
  }

  .er-site-footer-bottom {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--er-space-3) var(--er-space-6);
    padding-top: var(--er-space-6);
    border-top: 1px solid var(--er-border);
  }

  .er-site-footer-copyright {
    margin: 0;
  }

  .er-site-footer-row {
    display: flex;
    flex-wrap: wrap;
    gap: var(--er-space-2) var(--er-space-5);
  }

  .er-site-footer-social {
    margin-left: auto;
  }

  /* Wide: the brand beside the columns. */
  @container (min-width: 48rem) {
    .er-site-footer-top {
      grid-template-columns: minmax(14rem, 1fr) 2fr;
    }
  }
}
</style>
