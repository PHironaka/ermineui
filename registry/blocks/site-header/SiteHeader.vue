<script setup lang="ts">
import { ref } from 'vue'
import { Button } from '../../ui/button'
import { NavigationMenu, NavigationMenuContent, NavigationMenuItem, NavigationMenuLink, NavigationMenuTrigger } from '../../ui/navigation-menu'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '../../ui/sheet'
import { ThemeToggle } from '../../ui/theme-toggle'
import { sampleBrand, sampleNav, type SiteBrand, type SiteLink, type SiteNavItem } from './sample-data'

const props = withDefaults(
  defineProps<{
    brand?: SiteBrand
    /** The main links. One with `children` opens a panel of further links. */
    items?: SiteNavItem[]
    /** The `href` of the page the reader is on, to mark its link. */
    current?: string
    /** `null` leaves the button out. */
    primaryAction?: SiteLink | null
    secondaryAction?: SiteLink | null
    /** Show a light / dark button among the actions. */
    themeToggle?: boolean
    /** Stay at the top of the window while the page scrolls. */
    sticky?: boolean
    /** Accessible name of the navigation. */
    label?: string
  }>(),
  {
    brand: () => sampleBrand,
    items: () => sampleNav,
    primaryAction: () => ({ label: 'Start free', href: '#' }),
    secondaryAction: () => ({ label: 'Sign in', href: '#' }),
    themeToggle: true,
    label: 'Main',
  },
)

defineSlots<{
  /** Replaces the brand's name, e.g. with a logo. Keep the name in it as text or alt text. */
  logo?: () => unknown
  /** Replaces the buttons on the right. Shown again at the foot of the menu on narrow screens. */
  actions?: () => unknown
}>()

const menuOpen = ref(false)
const isCurrent = (link: Partial<SiteLink>) => !!props.current && link.href === props.current
</script>

<template>
  <header class="er-site-header" :data-sticky="sticky || undefined">
    <div class="er-site-header-bar">
      <a class="er-site-header-brand" :href="brand.href">
        <slot name="logo">{{ brand.name }}</slot>
      </a>

      <NavigationMenu class="er-site-header-nav" :label="label">
        <NavigationMenuItem v-for="item in items" :key="item.label">
          <template v-if="item.children?.length">
            <NavigationMenuTrigger>{{ item.label }}</NavigationMenuTrigger>
            <NavigationMenuContent>
              <NavigationMenuLink v-for="child in item.children" :key="child.label" :href="child.href" :description="child.description" :active="isCurrent(child)">
                {{ child.label }}
              </NavigationMenuLink>
            </NavigationMenuContent>
          </template>
          <NavigationMenuLink v-else :href="item.href" :active="isCurrent(item)">{{ item.label }}</NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenu>

      <div class="er-site-header-actions">
        <ThemeToggle v-if="themeToggle" />
        <div class="er-site-header-wide">
          <slot name="actions">
            <Button v-if="secondaryAction" as="a" variant="ghost" :href="secondaryAction.href">{{ secondaryAction.label }}</Button>
            <Button v-if="primaryAction" as="a" :href="primaryAction.href">{{ primaryAction.label }}</Button>
          </slot>
        </div>
        <Button class="er-site-header-burger" variant="outline" size="icon" aria-label="Menu" :aria-expanded="menuOpen" @click="menuOpen = true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
        </Button>
      </div>
    </div>

    <!-- On narrow screens the links move into a panel from the side. -->
    <Sheet v-model:open="menuOpen">
      <SheetContent side="right" class="er-site-header-sheet">
        <SheetHeader><SheetTitle>{{ brand.name }}</SheetTitle></SheetHeader>
        <nav :aria-label="label">
          <ul class="er-site-header-list">
            <li v-for="item in items" :key="item.label">
              <template v-if="item.children?.length">
                <p class="er-site-header-group">{{ item.label }}</p>
                <ul>
                  <li v-for="child in item.children" :key="child.label">
                    <a :href="child.href" :aria-current="isCurrent(child) ? 'page' : undefined" @click="menuOpen = false">{{ child.label }}</a>
                  </li>
                </ul>
              </template>
              <a v-else :href="item.href" :aria-current="isCurrent(item) ? 'page' : undefined" @click="menuOpen = false">{{ item.label }}</a>
            </li>
          </ul>
        </nav>
        <div class="er-site-header-sheet-actions">
          <slot name="actions">
            <Button v-if="primaryAction" as="a" :href="primaryAction.href">{{ primaryAction.label }}</Button>
            <Button v-if="secondaryAction" as="a" variant="outline" :href="secondaryAction.href">{{ secondaryAction.label }}</Button>
          </slot>
        </div>
      </SheetContent>
    </Sheet>
  </header>
</template>

<style>
@layer components {
  .er-site-header {
    container-type: inline-size;
    border-bottom: 1px solid var(--er-border);
    background: var(--er-background);
  }

  .er-site-header[data-sticky] {
    position: sticky;
    top: 0;
    z-index: calc(var(--er-z-overlay) - 1);
    background: color-mix(in oklab, var(--er-background) 88%, transparent);
    backdrop-filter: blur(10px);
  }

  .er-site-header-bar {
    display: flex;
    align-items: center;
    gap: 1.5rem;
    max-width: 72rem;
    min-height: 3.75rem;
    margin-inline: auto;
    padding: 0.5rem 1rem;
  }

  .er-site-header-brand {
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    gap: 0.5rem;
    border-radius: var(--er-radius-sm);
    color: var(--er-foreground);
    font-family: var(--er-font-display, inherit);
    font-size: 1.0625rem;
    font-weight: var(--er-weight-semibold);
    text-decoration: none;
  }

  .er-site-header-brand:focus-visible {
    outline: 2px solid var(--er-ring);
    outline-offset: 2px;
  }

  .er-site-header-actions {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-left: auto;
  }

  .er-site-header-wide {
    display: flex;
    gap: 0.5rem;
  }

  /* Narrow: the links and buttons give way to the menu button. */
  .er-site-header-nav,
  .er-site-header-wide {
    display: none;
  }

  @container (min-width: 48rem) {
    .er-site-header-nav,
    .er-site-header-wide {
      display: flex;
    }

    /* Scoped under the header so it outranks .er-button's own display, whichever stylesheet loads last. */
    .er-site-header .er-site-header-burger {
      display: none;
    }
  }

  .er-site-header-sheet {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
  }

  .er-site-header-list,
  .er-site-header-list ul {
    display: grid;
    gap: 0.125rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .er-site-header-list ul {
    margin-bottom: 0.75rem;
  }

  .er-site-header-list a {
    display: block;
    padding: 0.5rem 0.625rem;
    border-radius: var(--er-radius-md);
    color: var(--er-foreground);
    font-weight: var(--er-weight-medium);
    text-decoration: none;
  }

  .er-site-header-list a:hover {
    background: var(--er-muted);
  }

  .er-site-header-list a[aria-current='page'] {
    background: var(--er-accent);
    color: var(--er-accent-foreground);
  }

  .er-site-header-list a:focus-visible {
    outline: 2px solid var(--er-ring);
    outline-offset: -2px;
  }

  .er-site-header-group {
    margin: 0.5rem 0 0.25rem;
    padding: 0 0.625rem;
    color: var(--er-muted-foreground);
    font-size: 0.75rem;
    font-weight: var(--er-weight-semibold);
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .er-site-header-sheet-actions {
    display: grid;
    gap: 0.5rem;
    margin-top: auto;
  }
}
</style>
