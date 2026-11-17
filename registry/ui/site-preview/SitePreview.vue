<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'

const props = withDefaults(
  defineProps<{
    /** The page to show, loaded live in a frame. Pages that refuse to be framed (X-Frame-Options) stay blank: pass `image` for those. */
    src?: string
    /** A screenshot to show instead of a live page. */
    image?: string
    /** What the page is: the frame's title, or the screenshot's alt text. */
    title: string
    /** The browser size the live page is drawn at before it is scaled down, like the capture size of a screenshot. */
    viewportWidth?: number
    viewportHeight?: number
    /** Width over height of the card, such as "16 / 10". The page is cropped to it. */
    aspectRatio?: string
    /** Which part survives the crop: the top of the page, or its middle. */
    anchor?: 'top' | 'center'
    /** Let the live page take clicks, scrolling and focus. Off, it behaves like a picture. */
    interactive?: boolean
    /** Load the live page only as it nears the screen. */
    loading?: 'lazy' | 'eager'
  }>(),
  { viewportWidth: 1440, viewportHeight: 900, aspectRatio: '16 / 10', anchor: 'top', interactive: false, loading: 'lazy' },
)

const root = useTemplateRef<HTMLElement>('root')
const box = ref({ width: 0, height: 0 })
let observer: ResizeObserver | undefined

onMounted(() => {
  observer = new ResizeObserver(([entry]) => {
    if (entry) box.value = { width: entry.contentRect.width, height: entry.contentRect.height }
  })
  observer.observe(root.value!)
})
onBeforeUnmount(() => observer?.disconnect())

/** Scale the page so its viewport covers the card, centred across and pinned to the anchor down. */
const frameStyle = computed(() => {
  const { width, height } = box.value
  const { viewportWidth: vw, viewportHeight: vh } = props
  const scale = width && height ? Math.max(width / vw, height / vh) : 0
  return {
    width: `${vw}px`,
    height: `${vh}px`,
    left: `${(width - vw * scale) / 2}px`,
    top: `${props.anchor === 'top' ? 0 : (height - vh * scale) / 2}px`,
    transform: `scale(${scale})`,
    visibility: scale ? undefined : ('hidden' as const),
  }
})
</script>

<template>
  <div ref="root" class="er-site-preview" :data-anchor="anchor" :data-interactive="interactive ? '' : undefined" :style="{ aspectRatio }">
    <img v-if="image" class="er-site-preview-image" :src="image" :alt="title" draggable="false" />
    <!-- Not interactive, the frame is inert: no focus or clicks inside, so a card full of previews tabs like pictures. -->
    <iframe v-else-if="src" class="er-site-preview-frame" :src="src" :title="title" :loading="loading" :inert="!interactive" :style="frameStyle" />
  </div>
</template>

<style>
@layer components {
  .er-site-preview {
    --er-site-preview-radius: var(--er-radius-lg);
    position: relative;
    width: 100%;
    overflow: hidden;
    border-radius: var(--er-site-preview-radius);
    background: var(--er-muted);
  }

  /* A hairline inside the edge, over the page, so a white page still has a shape on a white background. */
  .er-site-preview::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    box-shadow: inset 0 0 0 1px var(--er-border);
    pointer-events: none;
  }

  .er-site-preview-image {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: 50% 0%;
  }

  .er-site-preview[data-anchor='center'] .er-site-preview-image {
    object-position: 50% 50%;
  }

  .er-site-preview-frame {
    position: absolute;
    border: 0;
    transform-origin: 0 0;
    background: white;
    pointer-events: none;
  }

  .er-site-preview[data-interactive] .er-site-preview-frame {
    pointer-events: auto;
  }
}
</style>
