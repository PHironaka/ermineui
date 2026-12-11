<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { scatterOffsets, splitOffsets, splitText, type Scatter, type ScatterOrder } from './scatter'

const props = withDefaults(
  defineProps<{
    text: string
    /** Tag for the whole text, e.g. h1 for a name on a home page. */
    as?: string
    /** Move each letter on its own, or each word. */
    by?: 'letter' | 'word'
    /** Blow the letters across the page. Set it back to false and they fly home. */
    scattered?: boolean
    /**
     * Start scattered and fly together: as soon as the page shows it ('mount'), the first time it
     * is scrolled into view ('visible'), or not at all ('none').
     */
    appear?: 'mount' | 'visible' | 'none'
    /**
     * Ties the scatter to a value from 0 (together) to 1 (scattered) instead of playing it, e.g. the
     * scroll progress of a sticky-scroll step. While set, `scattered` and `appear` are ignored.
     */
    progress?: number
    /** How far towards a random spot on screen each letter goes: 1 is all the way across the page. */
    spread?: number
    /** The most a letter turns, either way, in degrees. */
    rotate?: number
    /** Which letters move first. */
    order?: ScatterOrder
    /**
     * 'random': each letter flies to its own spot on the page. 'split': the text splits in two and each half
     * slides straight out sideways to an edge, the first words to the left and the rest to the right, each half
     * in one piece; tied to `progress`, they move together from 0 to 1. Played in (`appear`), the words start at the edges and meet in the middle.
     */
    pattern?: 'random' | 'split'
    /**
     * What the letters scatter over: the browser window ('viewport'), or the box of the nearest positioned
     * parent ('parent'), e.g. a hero section or an intro sequence's frame, so they stay inside it.
     */
    bounds?: 'viewport' | 'parent'
    /** Fade letters out as they scatter, so the text disperses into nothing. */
    fade?: boolean
    /** How long one letter takes to fly, in ms. */
    duration?: number
    /** Time between the first letter leaving and the last, in ms. */
    stagger?: number
    /** The same seed scatters the letters to the same spots every time. */
    seed?: number
  }>(),
  {
    as: 'span',
    by: 'letter',
    appear: 'mount',
    progress: undefined,
    spread: 1,
    rotate: 60,
    order: 'random',
    pattern: 'random',
    bounds: 'viewport',
    duration: 1100,
    stagger: 500,
    seed: 1,
  },
)

const emit = defineEmits<{
  /** The letters stopped moving, together or scattered. */
  done: [state: 'gathered' | 'scattered']
}>()

const words = computed(() => {
  let index = 0
  return splitText(props.text, props.by).map((chars) => chars.map((char) => ({ char, index: index++ })))
})

const root = ref<HTMLElement | null>(null)
const scatters = ref<Scatter[]>([])
/** What the letters show: hidden while waiting to appear, scattered, or together. */
const state = ref<'waiting' | 'scattered' | 'gathered'>('gathered')
/** Whether a change of state is animated: off while a letter is put in place without being seen to move. */
const animate = ref(false)
const linked = computed(() => props.progress !== undefined)

let timer: ReturnType<typeof setTimeout> | undefined
let frame = 0
let observer: IntersectionObserver | undefined

const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** Works out each letter's spot from where it sits now. Transforms do not change offsetLeft, so a scattered letter measures where it belongs. */
function measure() {
  const element = root.value
  if (!element) return
  const box = element.getBoundingClientRect()
  const parent = props.bounds === 'parent' && element.offsetParent instanceof HTMLElement ? element.offsetParent.getBoundingClientRect() : undefined
  const area = parent
    ? { left: parent.left, top: parent.top, width: parent.width, height: parent.height }
    : { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight }
  const chars = Array.from(element.querySelectorAll<HTMLElement>('.er-scatter-text-char'))
  if (props.pattern === 'split') {
    const letters = chars.map((char) => ({
      left: box.left + char.offsetLeft,
      right: box.left + char.offsetLeft + char.offsetWidth,
      word: Number(char.dataset.word),
    }))
    scatters.value = splitOffsets(letters, area, { spread: props.spread })
    return
  }
  const centers = chars.map((char) => ({
    x: box.left + char.offsetLeft + char.offsetWidth / 2,
    y: box.top + char.offsetTop + char.offsetHeight / 2,
  }))
  scatters.value = scatterOffsets(centers, area, {
    spread: props.spread,
    rotate: props.rotate,
    order: props.order,
    seed: props.seed,
  })
}

/** Moves the letters to `next`, animated, and says so once the last one lands. */
function go(next: 'scattered' | 'gathered') {
  clearTimeout(timer)
  cancelAnimationFrame(frame)
  if (next === 'scattered') measure()
  animate.value = true
  state.value = next
  timer = setTimeout(() => emit('done', next), reducedMotion() ? 0 : props.duration + props.stagger)
}

/** Puts the letters at their scattered spots without being seen to move, then flies them home. */
async function playIn() {
  clearTimeout(timer)
  measure()
  animate.value = false
  state.value = 'scattered'
  await nextTick()
  // Two frames: the scattered spots have to be drawn once before the move to them can be animated from.
  frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(() => go('gathered'))
  })
}

function whenVisible() {
  const element = root.value
  if (!element) return
  if (typeof IntersectionObserver === 'undefined') return void playIn()
  const box = element.getBoundingClientRect()
  if (box.top < window.innerHeight && box.bottom > 0) return void playIn()
  state.value = 'waiting'
  observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return
      observer?.disconnect()
      void playIn()
    },
    { threshold: 0.3 },
  )
  observer.observe(element)
}

function onResize() {
  if (linked.value || state.value === 'scattered') measure()
}

onMounted(() => {
  window.addEventListener('resize', onResize)
  if (linked.value) return measure()
  if (props.scattered) {
    measure()
    state.value = 'scattered'
    return
  }
  if (props.appear === 'mount') void playIn()
  else if (props.appear === 'visible') whenVisible()
})

onBeforeUnmount(() => {
  clearTimeout(timer)
  cancelAnimationFrame(frame)
  observer?.disconnect()
  window.removeEventListener('resize', onResize)
})

watch(
  () => props.scattered,
  (scattered) => {
    if (linked.value) return
    observer?.disconnect()
    go(scattered ? 'scattered' : 'gathered')
  },
)

// A scroll-linked scatter measures again each time it sets off from together, so it spreads over the page as it is now.
watch(
  () => props.progress,
  (progress, previous) => {
    if (progress !== undefined && progress > 0 && !previous) measure()
  },
)

// New text: new letters, so new spots.
watch(
  () => [props.text, props.by, props.spread, props.rotate, props.order, props.pattern, props.bounds, props.seed],
  async () => {
    await nextTick()
    measure()
  },
)

defineExpose({
  /** Scatter the letters at once and fly them together again. */
  replay: playIn,
})

const charStyle = (index: number) => {
  const scatter = scatters.value[index]
  if (!scatter) return undefined
  return {
    '--er-scatter-x': `${scatter.x.toFixed(1)}px`,
    '--er-scatter-y': `${scatter.y.toFixed(1)}px`,
    '--er-scatter-turn': `${scatter.turn.toFixed(1)}deg`,
    '--er-scatter-order': scatter.order.toFixed(3),
  }
}
</script>

<template>
  <component
    :is="as"
    ref="root"
    class="er-scatter-text"
    :data-state="linked ? undefined : state"
    :data-motion="linked ? 'linked' : animate ? 'animate' : undefined"
    :data-fade="fade ? '' : undefined"
    :data-pattern="pattern"
    :style="{
      '--er-scatter-duration': `${duration}ms`,
      '--er-scatter-stagger': `${stagger}ms`,
      '--er-scatter-progress': linked ? Math.min(1, Math.max(0, progress!)) : undefined,
    }"
  >
    <!-- Read as one piece of text: a screen reader would spell out letters in separate boxes. -->
    <span class="er-scatter-text-label">{{ text }}</span>
    <span aria-hidden="true">
      <template v-for="(word, wordIndex) in words" :key="wordIndex">
        <span class="er-scatter-text-word"><span v-for="item in word" :key="item.index" class="er-scatter-text-char" :data-word="wordIndex" :style="charStyle(item.index)">{{ item.char }}</span></span>{{ wordIndex < words.length - 1 ? ' ' : '' }}
      </template>
    </span>
  </component>
</template>

<style>
@layer components {
  .er-scatter-text {
    /* Letters measure their place against this box. */
    position: relative;
  }

  .er-scatter-text-label {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* A word never breaks across lines, even with each of its letters in a box of its own. */
  .er-scatter-text-word {
    display: inline-block;
    white-space: nowrap;
  }

  .er-scatter-text-char {
    display: inline-block;
    /* Above the text around it while it flies over the page. */
    position: relative;
  }

  .er-scatter-text[data-state='waiting'] .er-scatter-text-char {
    opacity: 0;
  }

  .er-scatter-text[data-state='scattered'] .er-scatter-text-char {
    z-index: 1;
    /* Strewn over the page, a letter must not get in the way of a click on what it lands on. */
    pointer-events: none;
    transform: translate(var(--er-scatter-x, 0), var(--er-scatter-y, 0)) rotate(var(--er-scatter-turn, 0deg));
  }

  .er-scatter-text[data-state='scattered'][data-fade] .er-scatter-text-char {
    opacity: 0;
  }

  /* Flying home slows to a stop; flying out speeds up as it leaves. */
  .er-scatter-text[data-motion='animate'] .er-scatter-text-char {
    transition:
      transform var(--er-scatter-duration) cubic-bezier(0.16, 1, 0.3, 1),
      opacity var(--er-scatter-duration) ease-out;
    transition-delay: calc(var(--er-scatter-order, 0) * var(--er-scatter-stagger));
  }

  .er-scatter-text[data-motion='animate'][data-state='scattered'] .er-scatter-text-char {
    transition-timing-function: cubic-bezier(0.65, 0, 0.35, 1), ease-in;
  }

  /* Tied to a value: each letter makes its move over its own half of the range, the first from 0 to 0.5 and the last from 0.5 to 1. */
  .er-scatter-text[data-motion='linked'] .er-scatter-text-char {
    --er-scatter-step: clamp(0, calc(var(--er-scatter-progress, 0) * 2 - var(--er-scatter-order, 0)), 1);
    transform: translate(calc(var(--er-scatter-x, 0px) * var(--er-scatter-step)), calc(var(--er-scatter-y, 0px) * var(--er-scatter-step)))
      rotate(calc(var(--er-scatter-turn, 0deg) * var(--er-scatter-step)));
  }

  /* Split: the words move apart together, all the way from 0 to 1. */
  .er-scatter-text[data-motion='linked'][data-pattern='split'] .er-scatter-text-char {
    --er-scatter-step: clamp(0, var(--er-scatter-progress, 0), 1);
  }

  .er-scatter-text[data-motion='linked'][data-fade] .er-scatter-text-char {
    opacity: calc(1 - var(--er-scatter-step));
  }

  /* No flying for anyone who has asked for less motion: the text stays put, and a fading scatter only fades. */
  @media (prefers-reduced-motion: reduce) {
    .er-scatter-text .er-scatter-text-char,
    .er-scatter-text[data-state] .er-scatter-text-char,
    .er-scatter-text[data-motion='linked'] .er-scatter-text-char {
      transform: none;
      transition: opacity 200ms ease;
      transition-delay: 0ms;
    }

    .er-scatter-text[data-state='waiting'] .er-scatter-text-char {
      opacity: 1;
    }
  }
}
</style>
