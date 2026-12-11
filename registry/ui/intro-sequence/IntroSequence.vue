<script lang="ts">
export interface IntroImage {
  src: string
  /** Leave empty for the usual case: the pictures go by too fast to be content, so screen readers skip them. */
  alt?: string
}

/** 'rest': with `exit="none"`, the intro has finished and stays where it ended, as the top of the page. */
export type IntroPhase = 'loading' | 'images' | 'finale' | 'exit' | 'rest'
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { lockScroll } from '../../lib/scroll-lock'
import { introSpots, introTimeline } from './timeline'

const props = withDefaults(
  defineProps<{
    /** The pictures, in the order they come in. The last one is the one that fills the screen. */
    images: readonly IntroImage[]
    /** 'stack': each picture lands on the last one in the middle. 'scatter': they pop up all over the screen. */
    layout?: 'stack' | 'scatter'
    /**
     * 'fill': the last picture grows to cover the screen. 'row': they all line up side by side across the middle.
     * 'single': the others fade away and the last stays on its own in the middle. 'shrink': they all shrink away.
     */
    finale?: 'fill' | 'row' | 'single' | 'shrink'
    /**
     * 'up': the intro lifts away like a curtain. 'fade': it fades out. 'none': it stays where it ended, e.g. with the
     * pictures in a row, and becomes the top of the page; it then scrolls with the page instead of covering the screen.
     */
    exit?: 'up' | 'fade' | 'none'
    /** Time between one picture and the next, in ms. */
    interval?: number
    /** How long the last picture holds before the finale, in ms. */
    hold?: number
    /** The longest to wait for the pictures to load before starting anyway, in ms. */
    wait?: number
    /** Play only once per visit: a key it remembers in session storage. Without it, it plays on every page load. */
    once?: string
    /** Fill the nearest positioned parent instead of the whole screen, e.g. a hero section. Does not stop the page scrolling. */
    contained?: boolean
    /** The same seed puts scattered pictures in the same spots every time. */
    seed?: number
    skipLabel?: string
  }>(),
  {
    layout: 'stack',
    finale: 'fill',
    exit: 'up',
    interval: 260,
    hold: 500,
    wait: 3000,
    once: undefined,
    seed: 1,
    skipLabel: 'Skip intro',
  },
)

const emit = defineEmits<{
  /** The intro has gone and the page is uncovered: start what should follow it. */
  done: []
}>()

defineSlots<{
  /**
   * What shows over the pictures, e.g. a name. `phase` says how far it has got, and `progress` runs smoothly
   * from 0 when the first picture comes in to 1 as the intro starts to leave (or comes to rest), to time your own
   * animation to it. `remaining` is the same in ms still to go: Infinity until the pictures have loaded, 0 at the end.
   */
  default?: (props: { phase: IntroPhase; step: number; progress: number; remaining: number }) => unknown
}>()

const FINALE = 900
/** The single-picture finale is only the others fading, so it needs less time. */
const SINGLE = 700
const EXIT = 800
/** How long the row stays up, once lined up, before the intro leaves. */
const ROW_HOLD = 900
/** Gap between pictures in the row, in px. */
const ROW_GAP = 12

const root = ref<HTMLElement | null>(null)
const showing = ref(true)
const phase = ref<IntroPhase>('loading')
/** How many pictures have come in. */
const step = ref(0)
/** From 0 at the first picture to 1 as the intro leaves, updated every frame while it plays. */
const progress = ref(0)
/** Ms until the intro starts to leave or comes to rest; not known until the pictures have loaded. */
const remaining = ref(Number.POSITIVE_INFINITY)
let frame = 0
/** How long leaving takes: shorter when skipped. */
const exitTime = ref(EXIT)
/** The pictures have been measured into a row (only once the row finale starts, not when skipped before it). */
const lined = ref(false)
const spots = computed(() => introSpots(props.images.length, props.seed))

let timers: ReturnType<typeof setTimeout>[] = []
let unlock: (() => void) | undefined

function later(ms: number, run: () => void) {
  timers.push(setTimeout(run, ms))
}

function clear() {
  timers.forEach(clearTimeout)
  timers = []
}

function finish() {
  clear()
  cancelAnimationFrame(frame)
  showing.value = false
  unlock?.()
  unlock = undefined
  window.removeEventListener('keydown', skip)
  emit('done')
}

function leave(duration: number) {
  clear()
  cancelAnimationFrame(frame)
  progress.value = 1
  remaining.value = 0
  exitTime.value = duration
  phase.value = 'exit'
  later(duration, finish)
}

/** With `exit="none"`: the intro stops where it ends and stays, and stops covering the page. */
function rest() {
  clear()
  cancelAnimationFrame(frame)
  progress.value = 1
  remaining.value = 0
  phase.value = 'rest'
  unlock?.()
  unlock = undefined
  window.removeEventListener('keydown', skip)
  emit('done')
}

/** Brings every picture in and sets up the finale's end state at once, for skipping to the end. */
function arrive() {
  step.value = props.images.length
  if (props.finale === 'fill') measureFill()
  if (props.finale === 'row') {
    measureRow()
    lined.value = true
  }
}

/** Ends the intro now: it leaves straight away, quickly, or with `exit="none"` goes straight to how it ends. */
function skip() {
  if (!showing.value || phase.value === 'exit' || phase.value === 'rest') return
  if (props.exit === 'none') {
    arrive()
    return rest()
  }
  leave(EXIT / 2)
}

/** How far the last picture has to move and grow to cover the intro, worked out from where it is now. */
function measureFill() {
  const element = root.value
  const last = element?.querySelector<HTMLElement>('[data-last]')
  if (!element || !last) return
  const area = element.getBoundingClientRect()
  const box = last.getBoundingClientRect()
  if (!last.offsetWidth || !last.offsetHeight) return
  // A touch over, so no edge of the page peeps out at the corners.
  // The size from the layout box, which a picture still scaling in does not change; the centre from the drawn one.
  const scale = Math.max(area.width / last.offsetWidth, area.height / last.offsetHeight) * 1.02
  element.style.setProperty('--er-intro-fill-x', `${area.left + area.width / 2 - (box.left + box.width / 2)}px`)
  element.style.setProperty('--er-intro-fill-y', `${area.top + area.height / 2 - (box.top + box.height / 2)}px`)
  element.style.setProperty('--er-intro-fill-scale', scale.toFixed(3))
}

/**
 * Where each picture goes to line up in a row across the middle: an offset from where it sits now and a scale,
 * so the pictures fill the width (less a margin) but are never taller than 60% of the intro.
 */
function measureRow() {
  const element = root.value
  if (!element) return
  const pictures = [...element.querySelectorAll<HTMLElement>('.er-intro-image')]
  const first = pictures[0]
  if (!first?.offsetWidth || !first.offsetHeight) return
  const area = element.getBoundingClientRect()
  const ratio = first.offsetWidth / first.offsetHeight
  const margin = Math.min(48, area.width * 0.04)
  const count = pictures.length
  let width = (area.width - margin * 2 - ROW_GAP * (count - 1)) / count
  width = Math.min(width, area.height * 0.6 * ratio)
  const total = width * count + ROW_GAP * (count - 1)
  const start = area.left + (area.width - total) / 2
  const middle = area.top + area.height / 2
  pictures.forEach((picture, index) => {
    // The centre is not moved by the picture's own tilt or scale, and offsetWidth ignores both.
    const box = picture.getBoundingClientRect()
    const x = start + width / 2 + index * (width + ROW_GAP) - (box.left + box.width / 2)
    const y = middle - (box.top + box.height / 2)
    picture.style.setProperty('--er-intro-row-x', `${x}px`)
    picture.style.setProperty('--er-intro-row-y', `${y}px`)
    picture.style.setProperty('--er-intro-row-scale', (width / picture.offsetWidth).toFixed(3))
  })
}

/** Waits for the pictures, but no longer than `wait`, so a slow one cannot hold the page hostage. */
async function load() {
  const ready = props.images.map((image) => {
    const picture = new Image()
    picture.src = image.src
    return picture.decode().catch(() => undefined)
  })
  await Promise.race([Promise.all(ready), new Promise((resolve) => setTimeout(resolve, props.wait))])
}

async function play() {
  await load()
  if (!showing.value || phase.value === 'exit') return
  // A row that is leaving holds a moment first; one that stays has no need to.
  const finale = props.finale === 'single' ? SINGLE : props.finale === 'row' && props.exit !== 'none' ? FINALE + ROW_HOLD : FINALE
  const timeline = introTimeline({ count: props.images.length, interval: props.interval, hold: props.hold, finale, exit: EXIT })
  phase.value = 'images'
  const started = performance.now()
  const tick = (now: number) => {
    progress.value = timeline.exit ? Math.min(1, (now - started) / timeline.exit) : 1
    remaining.value = Math.max(0, timeline.exit - (now - started))
    if (progress.value < 1) frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)
  timeline.starts.forEach((start, index) => later(start, () => (step.value = index + 1)))
  later(timeline.finale, () => {
    if (props.finale === 'fill') measureFill()
    if (props.finale === 'row') {
      measureRow()
      lined.value = true
    }
    phase.value = 'finale'
  })
  later(timeline.exit, () => (props.exit === 'none' ? rest() : leave(EXIT)))
}

onMounted(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  let seen = false
  try {
    seen = !!props.once && sessionStorage.getItem(props.once) !== null
    if (props.once && !seen) sessionStorage.setItem(props.once, '1')
  } catch {
    // Storage can be blocked; then it plays every time.
  }
  if (reduced || seen) {
    if (props.exit !== 'none') return finish()
    // It stays as the top of the page, so show how it ends, without the motion.
    arrive()
    return rest()
  }
  if (!props.contained) unlock = lockScroll()
  // Any key skips it, wherever focus is: a reader who starts tabbing wants the page.
  window.addEventListener('keydown', skip)
  void play()
})

onBeforeUnmount(() => {
  clear()
  cancelAnimationFrame(frame)
  unlock?.()
  window.removeEventListener('keydown', skip)
})

defineExpose({ skip })

function imageState(index: number) {
  if (index >= step.value) return 'waiting'
  return index === step.value - 1 ? 'current' : 'past'
}
</script>

<template>
  <div
    v-if="showing"
    ref="root"
    class="er-intro"
    :data-layout="layout"
    :data-finale="finale"
    :data-exit="exit"
    :data-phase="phase"
    :data-lined="lined ? '' : undefined"
    :data-contained="contained ? '' : undefined"
    :style="{ '--er-intro-count': images.length, '--er-intro-finale': `${FINALE}ms`, '--er-intro-exit': `${exitTime}ms` }"
    @pointerdown="skip"
  >
    <div class="er-intro-stage">
      <div
        v-for="(image, index) in images"
        :key="index"
        class="er-intro-image"
        :data-state="imageState(index)"
        :data-last="index === images.length - 1 ? '' : undefined"
        :style="{
          '--er-intro-x': `${spots[index]!.x}%`,
          '--er-intro-y': `${spots[index]!.y}%`,
          '--er-intro-turn': `${spots[index]!.turn}deg`,
          '--er-intro-index': index,
          zIndex: index,
        }"
      >
        <img :src="image.src" :alt="image.alt ?? ''" decoding="async" />
      </div>
    </div>
    <div class="er-intro-content">
      <slot :phase="phase" :step="step" :progress="progress" :remaining="remaining" />
    </div>
    <button v-if="phase !== 'rest'" type="button" class="er-intro-skip" @pointerdown.stop @click="skip">{{ skipLabel }}</button>
  </div>
</template>

<style>
@layer components {
  .er-intro {
    position: fixed;
    inset: 0;
    z-index: var(--er-z-overlay);
    overflow: hidden;
    background: var(--er-background);
    color: var(--er-foreground);
    transition:
      transform var(--er-intro-exit) cubic-bezier(0.76, 0, 0.24, 1),
      opacity var(--er-intro-exit) ease;
  }

  .er-intro[data-contained] {
    position: absolute;
  }

  /* Once it has stopped, it is part of the page: it scrolls away with it and no longer stops clicks reaching what it covered. */
  .er-intro[data-phase='rest'] {
    position: absolute;
  }

  .er-intro[data-phase='exit'][data-exit='up'] {
    transform: translateY(-100%);
  }

  .er-intro[data-phase='exit'][data-exit='fade'] {
    opacity: 0;
  }

  .er-intro-stage {
    position: absolute;
    inset: 0;
  }

  .er-intro-image {
    position: absolute;
    top: 50%;
    left: 50%;
    width: var(--er-intro-width, min(36vw, 20rem));
    aspect-ratio: var(--er-intro-ratio, 3 / 4);
    overflow: hidden;
    border-radius: var(--er-intro-radius, 0);
    translate: -50% -50%;
    transition:
      transform 600ms cubic-bezier(0.16, 1, 0.3, 1),
      opacity 300ms ease,
      border-radius var(--er-intro-finale) ease;
  }

  .er-intro[data-contained] .er-intro-image {
    width: var(--er-intro-width, min(36%, 20rem));
  }

  .er-intro-image img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  /* Each picture comes in from small and lands at full size. */
  .er-intro-image[data-state='waiting'] {
    opacity: 0;
    transform: scale(0.6);
  }

  /* Scattered: each picture has its own spot and tilt; the last lands in the middle. */
  .er-intro[data-layout='scatter'] .er-intro-image {
    top: var(--er-intro-y);
    left: var(--er-intro-x);
    width: var(--er-intro-width, min(24vw, 14rem));
    /* The same list of functions as the row, so moving into it turns and slides smoothly. */
    transform: translate(0, 0) scale(1) rotate(var(--er-intro-turn));
  }

  .er-intro[data-layout='scatter'] .er-intro-image[data-state='waiting'] {
    transform: translate(0, 0) scale(0) rotate(var(--er-intro-turn));
  }

  /* Finale, fill: the last picture moves to the middle and grows to cover the screen, cropped at its edges. */
  .er-intro[data-finale='fill']:is([data-phase='finale'], [data-phase='exit'], [data-phase='rest']) .er-intro-image[data-last][data-state='current'] {
    border-radius: 0;
    transform: translate(var(--er-intro-fill-x, 0), var(--er-intro-fill-y, 0)) scale(var(--er-intro-fill-scale, 4));
    transition:
      transform var(--er-intro-finale) cubic-bezier(0.76, 0, 0.24, 1),
      border-radius var(--er-intro-finale) ease;
  }

  /* Finale, row: they all line up side by side across the middle, straightened, one just after another. */
  .er-intro[data-lined] .er-intro-image {
    transform: translate(var(--er-intro-row-x, 0), var(--er-intro-row-y, 0)) scale(var(--er-intro-row-scale, 1)) rotate(0deg);
    transition:
      transform var(--er-intro-finale) cubic-bezier(0.76, 0, 0.24, 1),
      opacity 300ms ease,
      border-radius var(--er-intro-finale) ease;
    transition-delay: calc(var(--er-intro-index) * 30ms);
  }

  /* Finale, single: the others fade away, leaving the last picture alone in the middle. */
  .er-intro[data-finale='single']:is([data-phase='finale'], [data-phase='exit'], [data-phase='rest']) .er-intro-image:not([data-last]) {
    opacity: 0;
    transition: opacity 450ms ease;
  }

  /* Finale, shrink: they all shrink away one after another, the newest first. */
  .er-intro[data-finale='shrink']:is([data-phase='finale'], [data-phase='exit'], [data-phase='rest']) .er-intro-image {
    opacity: 0;
    transform: scale(0);
    transition-duration: 500ms, 400ms;
    transition-delay: calc((var(--er-intro-count, 8) - var(--er-intro-index)) * 40ms);
  }

  .er-intro-content {
    position: absolute;
    inset: 0;
    z-index: 1000;
    display: grid;
    place-items: center;
    padding: var(--er-space-6);
    text-align: center;
    pointer-events: none;
  }

  .er-intro-skip {
    position: absolute;
    right: var(--er-space-4);
    bottom: var(--er-space-4);
    z-index: 1001;
    padding: var(--er-space-2) var(--er-space-3);
    border: 0;
    border-radius: var(--er-radius-control);
    background: color-mix(in oklab, var(--er-background) 70%, transparent);
    color: var(--er-foreground);
    font: inherit;
    font-size: 0.875rem;
    cursor: pointer;
    -webkit-backdrop-filter: blur(8px);
    backdrop-filter: blur(8px);
  }

  .er-intro-skip:focus-visible {
    outline: 2px solid var(--er-ring);
    outline-offset: 2px;
  }

  /* Nobody who has asked for less motion sees it, even before the script runs. */
  @media (prefers-reduced-motion: reduce) {
    .er-intro:not([data-exit='none']) {
      display: none;
    }

    /* One that stays is shown as it ends, straight away. */
    .er-intro[data-exit='none'],
    .er-intro[data-exit='none'] * {
      transition: none !important;
    }
  }
}
</style>
