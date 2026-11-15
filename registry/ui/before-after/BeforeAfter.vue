<script setup lang="ts">
withDefaults(
  defineProps<{
    /** The picture on the left of the divider. */
    before: string
    after: string
    /** Alt text for each picture: what it shows, not just "before". */
    beforeAlt: string
    afterAlt: string
    /** The small labels in the corners. Empty strings leave them out. */
    beforeLabel?: string
    afterLabel?: string
    /** Accessible name of the divider. */
    label?: string
    /** Width over height, such as "16 / 9". Both pictures are cropped to it. */
    aspectRatio?: string
  }>(),
  { beforeLabel: 'Before', afterLabel: 'After', label: 'Divider between before and after', aspectRatio: '3 / 2' },
)

/** Where the divider sits, from 0 (all "after") to 100 (all "before"). */
const position = defineModel<number>({ default: 50 })
</script>

<template>
  <div class="er-before-after" :style="{ '--er-before-after-position': `${position}%`, aspectRatio }">
    <img class="er-before-after-image" :src="after" :alt="afterAlt" draggable="false" />
    <!-- The "before" picture sits on top, cut off at the divider. -->
    <div class="er-before-after-before">
      <img class="er-before-after-image" :src="before" :alt="beforeAlt" draggable="false" />
    </div>
    <span v-if="beforeLabel" class="er-before-after-tag" data-side="before" aria-hidden="true">{{ beforeLabel }}</span>
    <span v-if="afterLabel" class="er-before-after-tag" data-side="after" aria-hidden="true">{{ afterLabel }}</span>
    <span class="er-before-after-line" aria-hidden="true">
      <span class="er-before-after-handle">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18-6-6 6-6M15 6l6 6-6 6" /></svg>
      </span>
    </span>
    <!-- A real slider over the whole picture: dragging anywhere moves the divider, and the arrow keys, Home and End work. -->
    <input
      v-model.number="position"
      class="er-before-after-range"
      type="range"
      min="0"
      max="100"
      step="1"
      :aria-label="label"
      :aria-valuetext="`${Math.round(position)}% ${beforeLabel || 'before'}, ${100 - Math.round(position)}% ${afterLabel || 'after'}`"
    />
  </div>
</template>

<style>
@layer components {
  .er-before-after {
    position: relative;
    width: 100%;
    overflow: hidden;
    border-radius: var(--er-radius-lg);
    background: var(--er-muted);
    user-select: none;
  }

  .er-before-after-image {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    pointer-events: none;
  }

  .er-before-after-before {
    position: absolute;
    inset: 0;
    clip-path: inset(0 calc(100% - var(--er-before-after-position)) 0 0);
  }

  .er-before-after-tag {
    position: absolute;
    top: 0.75rem;
    padding: 0.125rem 0.5rem;
    border-radius: var(--er-radius-sm);
    background: color-mix(in oklab, black 55%, transparent);
    color: white;
    font-size: 0.75rem;
    font-weight: var(--er-weight-semibold);
    pointer-events: none;
  }

  .er-before-after-tag[data-side='before'] {
    left: 0.75rem;
  }

  .er-before-after-tag[data-side='after'] {
    right: 0.75rem;
  }

  .er-before-after-line {
    position: absolute;
    top: 0;
    bottom: 0;
    left: var(--er-before-after-position);
    width: 2px;
    background: white;
    box-shadow: 0 0 0 1px color-mix(in oklab, black 25%, transparent);
    transform: translateX(-50%);
    pointer-events: none;
  }

  .er-before-after-handle {
    position: absolute;
    top: 50%;
    left: 50%;
    display: grid;
    place-items: center;
    width: 2.5rem;
    height: 2.5rem;
    border-radius: 50%;
    background: white;
    color: oklch(0.2 0 0);
    box-shadow: var(--er-shadow-md);
    transform: translate(-50%, -50%);
  }

  .er-before-after-handle svg {
    width: 1.25rem;
    height: 1.25rem;
  }

  .er-before-after-range {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    opacity: 0;
    cursor: ew-resize;
    touch-action: pan-y;
  }

  /* Focus is drawn on the handle, since the slider itself is invisible. */
  .er-before-after:has(.er-before-after-range:focus-visible) .er-before-after-handle {
    outline: 3px solid var(--er-ring);
    outline-offset: 2px;
  }
}
</style>
