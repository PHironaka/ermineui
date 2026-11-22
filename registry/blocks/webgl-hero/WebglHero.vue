<script setup lang="ts">
import { computed, onMounted, ref, useId } from 'vue'
import { Button } from '../../ui/button'
import { ShaderCanvas, shaders, type ShaderPreset, type ShaderSetup, type UniformValue } from '../../ui/shader-canvas'

export type WebglHeroAction = { label: string; href: string }

const props = withDefaults(
  defineProps<{
    /** One of the ready-made shaders. `fragment` or `setup` take its place. */
    preset?: ShaderPreset
    /** A fragment shader of your own (see ShaderCanvas for the uniforms it is given). */
    fragment?: string
    /** Your own WebGL scene in place of a fragment shader. */
    setup?: ShaderSetup
    uniforms?: Record<string, UniformValue>
    /** Theme colours handed to the shader, by uniform name. ShaderCanvas's defaults when left out. */
    colors?: Record<string, string>
    /** How fast the picture moves. */
    speed?: number
    eyebrow?: string
    title?: string
    description?: string
    /** `null` leaves the action out. */
    primaryAction?: WebglHeroAction | null
    secondaryAction?: WebglHeroAction | null
    /** `center` puts the text in the middle; `start` low on the left. */
    align?: 'center' | 'start'
    /** `screen` fills the window, `large` three quarters of it, `auto` fits the content. Or set `--er-webgl-hero-height`. */
    height?: 'screen' | 'large' | 'auto'
    /** How strongly the page colour is laid over the picture behind the text, from 0 to 1. */
    overlay?: number
    /** Heading level of the title. The hero usually holds the page's h1. */
    titleAs?: string
    pauseLabel?: string
    playLabel?: string
  }>(),
  {
    preset: 'aurora',
    speed: 1,
    eyebrow: 'Now in beta',
    title: 'Made for the way light moves',
    description: 'A WebGL background drawn in your theme’s colours, with no library behind it. It follows the pointer, rests off screen and holds still for readers who ask for less motion.',
    primaryAction: () => ({ label: 'Get started', href: '#' }),
    secondaryAction: () => ({ label: 'Read the docs', href: '#' }),
    align: 'center',
    height: 'screen',
    titleAs: 'h1',
    pauseLabel: 'Pause background animation',
    playLabel: 'Play background animation',
  },
)

defineSlots<{
  /** Along the top: your logo and navigation. */
  header?: () => unknown
  /** More under the description. */
  default?: () => unknown
  /** Links or buttons of your own in place of the two actions. */
  actions?: () => unknown
  /** Shown in place of the picture where WebGL is unavailable. */
  fallback?: () => unknown
}>()

const id = useId()
const fragment = computed(() => props.fragment ?? shaders[props.preset])
/** Set once the reader presses the button; until then the picture follows their motion setting. */
const choice = ref<'play' | 'pause'>()
const reduced = ref(false)
const failed = ref(false)
const motion = computed(() => choice.value ?? 'auto')
const playing = computed(() => (choice.value ? choice.value === 'play' : !reduced.value))

onMounted(() => {
  reduced.value = matchMedia('(prefers-reduced-motion: reduce)').matches
})

function toggle() {
  choice.value = playing.value ? 'pause' : 'play'
}
</script>

<template>
  <section
    class="er-webgl-hero"
    :data-align="align"
    :data-height="height"
    :style="overlay === undefined ? undefined : { '--er-webgl-hero-overlay': overlay }"
    :aria-labelledby="`${id}-title`"
  >
    <ShaderCanvas
      class="er-webgl-hero-canvas"
      :fragment="fragment"
      :setup="setup"
      :uniforms="uniforms"
      :colors="colors"
      :speed="speed"
      :motion="motion"
      @ready="failed = false"
      @error="failed = true"
    >
      <template v-if="$slots.fallback" #fallback><slot name="fallback" /></template>
    </ShaderCanvas>
    <div class="er-webgl-hero-scrim" />

    <div class="er-webgl-hero-content">
      <div v-if="$slots.header" class="er-webgl-hero-header"><slot name="header" /></div>

      <div class="er-webgl-hero-body">
        <p v-if="eyebrow" class="er-webgl-hero-eyebrow">{{ eyebrow }}</p>
        <component :is="titleAs" :id="`${id}-title`" class="er-webgl-hero-title">{{ title }}</component>
        <div v-if="description || $slots.default" class="er-webgl-hero-description">
          <p v-if="description">{{ description }}</p>
          <slot />
        </div>
        <div v-if="primaryAction || secondaryAction || $slots.actions" class="er-webgl-hero-actions">
          <slot name="actions">
            <Button v-if="primaryAction" as="a" size="lg" :href="primaryAction.href">{{ primaryAction.label }}</Button>
            <Button v-if="secondaryAction" as="a" size="lg" variant="outline" :href="secondaryAction.href">{{ secondaryAction.label }}</Button>
          </slot>
        </div>
      </div>

      <!-- Anything that moves for more than five seconds needs a way to stop it (WCAG 2.2.2). -->
      <button
        v-if="!failed"
        type="button"
        class="er-webgl-hero-toggle"
        :aria-label="playing ? pauseLabel : playLabel"
        @click="toggle"
      >
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path v-if="playing" d="M7 5h3.500v14H7zm6.500 0H17v14h-3.500z" />
          <path v-else d="M8 5.500v13l10.500-6.500z" />
        </svg>
      </button>
    </div>
  </section>
</template>

<style>
@layer components {
  .er-webgl-hero {
    --er-webgl-hero-overlay: 0.4;
    position: relative;
    isolation: isolate;
    display: grid;
    min-height: var(--er-webgl-hero-height, 100svh);
    overflow: clip;
    container-type: inline-size;
    background: var(--er-background);
    color: var(--er-foreground);
  }

  .er-webgl-hero[data-height='large'] {
    --er-webgl-hero-height: 75svh;
  }

  .er-webgl-hero[data-height='auto'] {
    --er-webgl-hero-height: auto;
  }

  .er-webgl-hero-canvas.er-shader-canvas,
  .er-webgl-hero-scrim {
    position: absolute;
    inset: 0;
    z-index: -1;
    height: 100%;
  }

  /* The page colour laid softly over the picture where the text sits, so the text keeps its contrast. */
  .er-webgl-hero-scrim {
    background: radial-gradient(
      70% 60% at 50% 50%,
      color-mix(in oklab, var(--er-background) calc(var(--er-webgl-hero-overlay) * 100%), transparent),
      transparent
    );
  }

  .er-webgl-hero[data-align='start'] .er-webgl-hero-scrim {
    background: linear-gradient(
      to top right,
      color-mix(in oklab, var(--er-background) calc(var(--er-webgl-hero-overlay) * 150%), transparent),
      transparent 70%
    );
  }

  .er-webgl-hero-content {
    display: grid;
    grid-template-rows: auto 1fr auto;
    --er-webgl-hero-gutter: var(--er-space-5);
    min-height: inherit;
    padding: var(--er-webgl-hero-gutter);
  }

  .er-webgl-hero-header {
    grid-row: 1;
  }

  .er-webgl-hero-body {
    grid-row: 2;
    display: grid;
    gap: var(--er-space-4);
    align-content: center;
    justify-items: center;
    max-width: 48rem;
    margin-inline: auto;
    padding-block: var(--er-space-16);
    text-align: center;
  }

  .er-webgl-hero[data-align='start'] .er-webgl-hero-body {
    align-content: end;
    justify-items: start;
    margin-inline: 0;
    text-align: start;
  }

  .er-webgl-hero-eyebrow {
    margin: 0;
    font-size: 0.8125rem;
    font-weight: var(--er-weight-medium);
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .er-webgl-hero-title {
    margin: 0;
    font-family: var(--er-font-display);
    font-size: clamp(2.5rem, 7cqi, 5.5rem);
    font-weight: var(--er-weight-semibold);
    letter-spacing: calc(-0.035em * var(--er-tracking-heading));
    text-transform: var(--er-display-case);
    line-height: 1;
    text-wrap: balance;
  }

  .er-webgl-hero-description {
    display: grid;
    gap: var(--er-space-3);
    max-width: 36rem;
    font-family: var(--er-font-prose);
    font-size: clamp(1rem, 1.6cqi, 1.25rem);
    line-height: 1.5;
    text-wrap: pretty;
  }

  .er-webgl-hero-description > * {
    margin: 0;
  }

  .er-webgl-hero-actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: inherit;
    gap: var(--er-space-3);
    margin-top: var(--er-space-2);
  }

  .er-webgl-hero[data-align='center'] .er-webgl-hero-actions {
    justify-content: center;
  }

  .er-webgl-hero-toggle {
    grid-row: 3;
    justify-self: end;
    display: grid;
    place-items: center;
    width: 2.25rem;
    height: 2.25rem;
    border: 1px solid var(--er-border);
    border-radius: 999px;
    background: color-mix(in oklab, var(--er-background) 70%, transparent);
    color: var(--er-foreground);
    cursor: pointer;
    -webkit-backdrop-filter: blur(8px);
    backdrop-filter: blur(8px);
  }

  .er-webgl-hero-toggle:hover {
    background: var(--er-background);
  }

  .er-webgl-hero-toggle:focus-visible {
    outline: 2px solid var(--er-ring);
    outline-offset: 2px;
  }

  .er-webgl-hero-toggle svg {
    width: 1rem;
    height: 1rem;
  }

  @container (min-width: 48rem) {
    .er-webgl-hero-content {
      --er-webgl-hero-gutter: var(--er-space-8);
    }
  }
}
</style>
