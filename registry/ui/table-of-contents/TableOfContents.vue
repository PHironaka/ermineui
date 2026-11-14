<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { TocItem } from './types'

const props = withDefaults(
  defineProps<{
    /** Accessible name of the navigation, also shown as its title. */
    label?: string
    /** The headings to list. Leave out to collect them from `content`. */
    items?: TocItem[]
    /** Where to collect headings from: an element or a selector. Default: the whole page. */
    content?: HTMLElement | string
    /** Which headings to collect. */
    headings?: string
    /** The element that scrolls, or a selector for it. Default: the page. */
    scrollRoot?: HTMLElement | string
    /** Space taken by a sticky header, in pixels: a heading counts as reached once it is this far from the top. */
    offset?: number
    /** Hide the title (the navigation keeps its name for screen readers). */
    hideLabel?: boolean
  }>(),
  { label: 'On this page', headings: 'h2, h3', offset: 0 },
)

const emit = defineEmits<{
  /** The section being read changed, or a link was pressed. */
  change: [id: string | undefined]
}>()

const list = ref<TocItem[]>(props.items ?? [])
const active = ref<string>()

function resolve(target: HTMLElement | string | undefined): HTMLElement | null {
  return typeof target === 'string' ? document.querySelector<HTMLElement>(target) : (target ?? null)
}

function slug(text: string): string {
  return (
    text
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-|-$/g, '') || 'section'
  )
}

/** Reads the headings from the page. A heading without an id is given one made from its text. */
function collect() {
  if (props.items) {
    list.value = props.items
    return
  }
  const scope = resolve(props.content) ?? document.body
  const found: TocItem[] = []
  for (const heading of scope.querySelectorAll<HTMLElement>(props.headings)) {
    // Headings inside the navigation itself, or hidden ones, are not part of the page's outline.
    if (heading.closest('.er-toc') || heading.closest('[hidden], [aria-hidden="true"]')) continue
    const text = heading.textContent?.trim() ?? ''
    if (!text) continue
    if (!heading.id) {
      let id = slug(text)
      for (let n = 2; document.getElementById(id); n++) id = `${slug(text)}-${n}`
      heading.id = id
    }
    found.push({ id: heading.id, text, level: Number(heading.tagName[1]) || 2 })
  }
  list.value = found
}

/** The section being read is the last heading that has scrolled up to the top, give or take the offset. */
function update() {
  const root = resolve(props.scrollRoot)
  const top = (root ? root.getBoundingClientRect().top : 0) + props.offset + 8
  let current: string | undefined
  for (const item of list.value) {
    const el = document.getElementById(item.id)
    if (!el) continue
    if (el.getBoundingClientRect().top <= top) current = item.id
    else break
  }
  // At the very bottom the last sections may never reach the top, so the last one counts as reached.
  const scroller = root ?? document.documentElement
  if (list.value.length && scroller.scrollTop > 0 && scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2) {
    current = list.value[list.value.length - 1]!.id
  }
  current ??= list.value[0]?.id
  // After a link is pressed, its section stays marked while its heading is still in view, even
  // when the page could not scroll far enough to bring it to the top.
  if (pinned) {
    const heading = document.getElementById(pinned)?.getBoundingClientRect()
    const view = root?.getBoundingClientRect() ?? { top: 0, bottom: window.innerHeight }
    if (heading && heading.bottom > view.top && heading.top < view.bottom) current = pinned
    else pinned = undefined
  }
  if (current !== active.value) {
    active.value = current
    emit('change', current)
  }
}

let frame = 0
function schedule() {
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(update)
}

let listening: EventTarget | null = null
function listen() {
  listening?.removeEventListener('scroll', schedule)
  listening = resolve(props.scrollRoot) ?? window
  listening.addEventListener('scroll', schedule, { passive: true })
}

let pinned: string | undefined
function onPick(id: string) {
  pinned = id
  // Mark the section straight away, rather than waiting for the scroll to settle on it.
  active.value = id
  emit('change', id)
}

/** Read the headings again, after the content has changed. */
function refresh() {
  collect()
  update()
}

defineExpose({ refresh })

onMounted(() => {
  collect()
  listen()
  window.addEventListener('resize', schedule, { passive: true })
  update()
})

watch(() => props.items, refresh, { deep: true })
watch(
  () => [props.content, props.headings],
  () => refresh(),
)
watch(
  () => props.scrollRoot,
  () => {
    listen()
    update()
  },
)

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  listening?.removeEventListener('scroll', schedule)
  window.removeEventListener('resize', schedule)
})
</script>

<template>
  <nav class="er-toc" :aria-label="label">
    <p v-if="!hideLabel" class="er-toc-label" aria-hidden="true">{{ label }}</p>
    <ul class="er-toc-list">
      <li v-for="item in list" :key="item.id" class="er-toc-item" :data-level="item.level" :style="{ '--er-toc-depth': Math.max(0, item.level - 2) }">
        <a
          class="er-toc-link"
          :href="`#${item.id}`"
          :aria-current="active === item.id ? 'location' : undefined"
          :data-state="active === item.id ? 'active' : undefined"
          @click="onPick(item.id)"
          >{{ item.text }}</a
        >
      </li>
    </ul>
  </nav>
</template>

<style>
@layer components {
  .er-toc {
    font-size: 0.8125rem;
  }

  .er-toc-label {
    margin: 0 0 0.5rem;
    color: var(--er-foreground);
    font-weight: var(--er-weight-semibold);
  }

  .er-toc-list {
    margin: 0;
    padding: 0;
    border-left: 1px solid var(--er-border);
    list-style: none;
  }

  .er-toc-link {
    display: block;
    margin-left: -1px;
    padding: 0.3125rem 0 0.3125rem calc(0.75rem + var(--er-toc-depth, 0) * 0.75rem);
    border-left: 2px solid transparent;
    color: var(--er-muted-foreground);
    line-height: 1.35;
    text-decoration: none;
    transition:
      color var(--er-duration),
      border-color var(--er-duration);
  }

  .er-toc-link:hover {
    color: var(--er-foreground);
  }

  .er-toc-link[data-state='active'] {
    border-left-color: var(--er-primary);
    color: var(--er-foreground);
    font-weight: var(--er-weight-medium);
  }

  .er-toc-link:focus-visible {
    border-radius: 2px;
    outline: 2px solid var(--er-ring);
    outline-offset: -2px;
  }
}
</style>
