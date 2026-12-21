<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { formatHotkey, isApple, useHotkey, type Hotkey } from '../hotkey'

const props = withDefaults(
  defineProps<{
    /** The key command that shows and hides the grid. `Mod` is ⌘ on a Mac and Ctrl elsewhere. `false` turns it off. */
    hotkey?: Hotkey | false
    /** Number of columns. */
    columns?: number
    /** Space between columns, as any CSS length. */
    gutter?: string
    /** Space from the edges of the screen to the first and last column. */
    margin?: string
    /** Widest the columns get, centred, as any CSS length; `none` fills the screen. Match your page container. */
    maxWidth?: string
    /** Height of baseline rows in pixels, drawn as lines that move with the page. 0 draws none. */
    baseline?: number
    /** Colour of the columns. Defaults to a see-through red, like design tools. */
    color?: string
    /** Show a tag in the corner with the grid's size and the key command to hide it. */
    label?: boolean
  }>(),
  { hotkey: 'Mod+G', columns: 12, gutter: 'var(--er-space-6)', margin: 'var(--er-space-6)', maxWidth: 'none', baseline: 0, label: true },
)

const open = defineModel<boolean>('open', { default: false })

useHotkey(() => props.hotkey, () => (open.value = !open.value))

// Worked out after mount: the server cannot know the reader's system.
const apple = ref(false)
onMounted(() => (apple.value = isApple()))
const keys = computed(() => (props.hotkey ? formatHotkey(props.hotkey, apple.value) : ''))

// Said once for each change, not on first load.
const announcement = ref('')
watch(open, (shown) => {
  announcement.value = shown ? `Layout grid shown, ${props.columns} columns` : 'Layout grid hidden'
})

// Baseline rows belong to the page, so they move as it scrolls.
const scroll = ref(0)
function onScroll() {
  scroll.value = window.scrollY
}
watch(
  () => open.value && props.baseline > 0,
  (listen) => {
    if (typeof window === 'undefined') return
    if (listen) {
      onScroll()
      window.addEventListener('scroll', onScroll, { passive: true })
    } else window.removeEventListener('scroll', onScroll)
  },
  { immediate: true },
)
onBeforeUnmount(() => window.removeEventListener('scroll', onScroll))

const style = computed(() => ({
  '--er-grid-columns': String(props.columns),
  '--er-grid-gutter': props.gutter,
  '--er-grid-margin': props.margin,
  '--er-grid-max-width': props.maxWidth,
  '--er-grid-baseline': `${props.baseline}px`,
  '--er-grid-scroll': `${-scroll.value}px`,
  ...(props.color ? { '--er-grid-color': props.color } : {}),
}))
</script>

<template>
  <span class="er-grid-overlay-sr" role="status">{{ announcement }}</span>
  <div v-if="open" class="er-grid-overlay" :style="style" :data-baseline="baseline > 0 ? '' : undefined" aria-hidden="true">
    <div class="er-grid-overlay-columns">
      <span v-for="column in columns" :key="column" class="er-grid-overlay-column" />
    </div>
    <span v-if="label" class="er-grid-overlay-label">
      {{ columns }} columns<template v-if="baseline"> · {{ baseline }}px rows</template><template v-if="keys"> · {{ keys }} to hide</template>
    </span>
  </div>
</template>

<style>
@layer components {
  .er-grid-overlay {
    --er-grid-color: color-mix(in oklch, var(--er-destructive) 12%, transparent);
    --er-grid-line: color-mix(in oklch, var(--er-destructive) 20%, transparent);
    position: fixed;
    z-index: calc(var(--er-z-toast) + 1);
    inset: 0;
    pointer-events: none;
  }

  .er-grid-overlay[data-baseline] {
    background-image: linear-gradient(to bottom, transparent calc(var(--er-grid-baseline) - 1px), var(--er-grid-line) 0);
    background-position: 0 var(--er-grid-scroll);
    background-size: 100% var(--er-grid-baseline);
  }

  .er-grid-overlay-columns {
    display: grid;
    grid-template-columns: repeat(var(--er-grid-columns), minmax(0, 1fr));
    column-gap: var(--er-grid-gutter);
    box-sizing: border-box;
    max-width: var(--er-grid-max-width);
    height: 100%;
    margin-inline: auto;
    padding-inline: var(--er-grid-margin);
  }

  .er-grid-overlay-column {
    background: var(--er-grid-color);
  }

  .er-grid-overlay-label {
    position: absolute;
    right: var(--er-space-3);
    bottom: var(--er-space-3);
    padding: var(--er-space-1) var(--er-space-2);
    border-radius: var(--er-radius-sm);
    background: var(--er-foreground);
    color: var(--er-background);
    font-family: var(--er-font-mono);
    font-size: 0.6875rem;
    font-variant-numeric: tabular-nums;
  }

  .er-grid-overlay-sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
}
</style>
