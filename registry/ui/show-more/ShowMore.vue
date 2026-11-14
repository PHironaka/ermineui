<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** Lines of text shown while closed. */
    lines?: number
    /**
     * Cut at a height instead of a number of lines, for content that is not one run of text
     * (lists, pictures). Any CSS length, e.g. "12rem". The cut is faded out.
     */
    maxHeight?: string
    moreLabel?: string
    lessLabel?: string
  }>(),
  { lines: 3, moreLabel: 'Show more', lessLabel: 'Show less' },
)

/** Whether everything is showing. */
const open = defineModel<boolean>('open', { default: false })

const uid = useId()
const content = ref<HTMLElement | null>(null)
/** Whether there is more than fits: with nothing cut off, there is no button. */
const overflowing = ref(false)

function measure() {
  const el = content.value
  if (!el || open.value) return
  overflowing.value = el.scrollHeight > el.clientHeight + 1
}

let observer: ResizeObserver | undefined
onMounted(() => {
  measure()
  observer = new ResizeObserver(measure)
  if (content.value) observer.observe(content.value)
})
onBeforeUnmount(() => observer?.disconnect())
watch(open, (now) => !now && requestAnimationFrame(measure))
watch(() => [props.lines, props.maxHeight], () => requestAnimationFrame(measure))
</script>

<template>
  <div class="er-show-more" :data-state="open ? 'open' : 'closed'" :data-mode="maxHeight ? 'height' : 'lines'" :data-overflowing="overflowing ? '' : undefined">
    <div :id="`${uid}-content`" ref="content" class="er-show-more-content" :style="{ '--er-show-more-lines': lines, '--er-show-more-height': maxHeight }">
      <slot />
    </div>
    <button
      v-if="overflowing || open"
      type="button"
      class="er-show-more-toggle"
      :aria-expanded="open"
      :aria-controls="`${uid}-content`"
      @click="open = !open"
    >
      {{ open ? lessLabel : moreLabel }}
    </button>
  </div>
</template>

<style>
@layer components {
  .er-show-more {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.25rem;
  }

  .er-show-more-content {
    width: 100%;
  }

  .er-show-more[data-state='closed'][data-mode='lines'] .er-show-more-content {
    display: -webkit-box;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: var(--er-show-more-lines);
    line-clamp: var(--er-show-more-lines);
  }

  .er-show-more[data-state='closed'][data-mode='height'] .er-show-more-content {
    max-height: var(--er-show-more-height);
    overflow: hidden;
  }

  /* The cut fades out, so it reads as more to come rather than the end. */
  .er-show-more[data-state='closed'][data-mode='height'][data-overflowing] .er-show-more-content {
    mask-image: linear-gradient(to bottom, black calc(100% - 3rem), transparent);
  }

  .er-show-more-toggle {
    padding: 0;
    border: 0;
    border-radius: 2px;
    background: none;
    color: var(--er-foreground);
    font: inherit;
    font-size: 0.875rem;
    font-weight: var(--er-weight-medium);
    text-decoration: underline;
    text-underline-offset: 3px;
    cursor: pointer;
  }

  .er-show-more-toggle:hover {
    text-decoration-thickness: 2px;
  }

  .er-show-more-toggle:focus-visible {
    outline: 2px solid var(--er-ring);
    outline-offset: 2px;
  }
}
</style>
