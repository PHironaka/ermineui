<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { aurora } from './shaders'
import { colorToRgb, fragmentScene, type FrameState, type GL, type ShaderScene, type ShaderSetup, type UniformValue } from './webgl'

const props = withDefaults(
  defineProps<{
    /**
     * A fragment shader in GLSL ES 1.00, or 3.00 if it starts with `#version 300 es`. It is drawn over
     * the whole canvas and given `u_time`, `u_resolution`, `u_pointer`, `u_pixel_ratio` and the `colors`.
     */
    fragment?: string
    /** Your own WebGL in place of `fragment`: you get the context, and draw each frame (see `ShaderSetup`). */
    setup?: ShaderSetup
    /** More uniforms, by name: a number for a float, an array of 2–4 for a vec. */
    uniforms?: Record<string, UniformValue>
    /** Theme colours handed to the shader as vec3 uniforms, by uniform name. Any CSS colour, `var()` included. */
    colors?: Record<string, string>
    /**
     * `auto` moves unless the reader asks for less motion, when it draws one still frame.
     * `play` moves anyway (after the reader has pressed a play button, say). `pause` holds the current frame.
     */
    motion?: 'auto' | 'play' | 'pause'
    /** How fast `u_time` runs. */
    speed?: number
    /** Follow the pointer anywhere over the canvas, even with content on top. */
    interactive?: boolean
    /** Caps the drawing resolution: 2 is sharp on most screens; 1 is a lot cheaper on a big one. */
    maxPixelRatio?: number
    /** What the picture shows, for screen readers. Without it the canvas is decoration and hidden from them. */
    label?: string
  }>(),
  {
    fragment: aurora,
    uniforms: () => ({}),
    colors: () => ({ u_background: 'var(--er-background)', u_foreground: 'var(--er-foreground)', u_primary: 'var(--er-primary)' }),
    motion: 'auto',
    speed: 1,
    interactive: true,
    maxPixelRatio: 2,
  },
)

const emit = defineEmits<{
  /** The context is ready and the first frame is drawn. */
  ready: [gl: GL]
  /** WebGL is unavailable or the shader failed; the message is the driver's. The fallback slot shows. */
  error: [message: string]
}>()

defineSlots<{
  /** Shown where WebGL is unavailable or the shader fails. A soft gradient in the theme's colours by default. */
  fallback?: () => unknown
}>()

const canvas = ref<HTMLCanvasElement | null>(null)
const probe = ref<HTMLElement | null>(null)
const failed = ref(false)

let gl: GL | undefined
let scene: ShaderScene | undefined
let frame = 0
let last = 0
let time = 0
let inView = true
let reduced = false
let colorsChanged = 0
const pointer: [number, number] = [0.5, 0.5]
const target: [number, number] = [0.5, 0.5]
let colors: Record<string, [number, number, number]> = {}
const cleanup: (() => void)[] = []

function moving() {
  if (props.motion === 'pause') return false
  return props.motion === 'play' || !reduced
}

function running() {
  return !!scene && moving() && inView && !document.hidden
}

function draw(delta: number) {
  const el = canvas.value
  if (!gl || !scene || !el || gl.isContextLost()) return
  const pixelRatio = Math.min(window.devicePixelRatio || 1, props.maxPixelRatio)
  const width = Math.max(1, Math.round(el.clientWidth * pixelRatio))
  const height = Math.max(1, Math.round(el.clientHeight * pixelRatio))
  if (el.width !== width || el.height !== height) {
    el.width = width
    el.height = height
  }
  const state: FrameState = { gl, time, delta, width, height, pixelRatio, pointer, colors, uniforms: props.uniforms }
  scene.frame(state)
}

function tick(now: number) {
  frame = 0
  if (!running()) return
  // Capped, so coming back to a tab or scrolling back into view carries on rather than jumping ahead.
  const delta = Math.min((now - last) / 1000, 0.1)
  last = now
  time += delta * props.speed
  // The pointer is eased so the picture follows it smoothly rather than snapping to it.
  const ease = 1 - Math.exp(-delta * 4)
  pointer[0] += (target[0] - pointer[0]) * ease
  pointer[1] += (target[1] - pointer[1]) * ease
  draw(delta)
  frame = requestAnimationFrame(tick)
}

/** Start the loop if it should run, or draw one still frame if it should not. */
function update() {
  if (running()) {
    if (!frame) {
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
  } else {
    stop()
    draw(0)
  }
}

function stop() {
  if (frame) cancelAnimationFrame(frame)
  frame = 0
}

function readColors() {
  const el = probe.value
  if (!el) return false
  const next: Record<string, [number, number, number]> = {}
  for (const [name, value] of Object.entries(props.colors)) {
    // A var() or light-dark() means nothing to a canvas, so let the page resolve it first.
    el.style.color = value
    next[name] = colorToRgb(getComputedStyle(el).color)
  }
  const changed = JSON.stringify(next) !== JSON.stringify(colors)
  colors = next
  return changed
}

/** Theme switches can come in bursts of class changes; the colours are read once, on the next frame. */
function themeChanged() {
  if (colorsChanged) return
  colorsChanged = requestAnimationFrame(() => {
    colorsChanged = 0
    if (readColors() && !frame) draw(0)
  })
}

function fail(message: string) {
  stop()
  scene = undefined
  failed.value = true
  emit('error', message)
}

function build() {
  const el = canvas.value
  if (!el) return
  scene?.dispose?.()
  scene = undefined
  if (!gl) {
    const options: WebGLContextAttributes = { antialias: false, alpha: true, premultipliedAlpha: false, powerPreference: 'low-power' }
    gl = (el.getContext('webgl2', options) ?? el.getContext('webgl', options) ?? undefined) as GL | undefined
    if (!gl) return fail('WebGL is not available')
  }
  try {
    scene = (props.setup ?? fragmentScene(props.fragment))(gl, el)
  } catch (error) {
    return fail(error instanceof Error ? error.message : String(error))
  }
  failed.value = false
  readColors()
  draw(0)
  emit('ready', gl)
  update()
}

function onPointerMove(event: PointerEvent) {
  const el = canvas.value
  if (!el || !props.interactive) return
  const box = el.getBoundingClientRect()
  if (!box.width || !box.height) return
  const x = (event.clientX - box.left) / box.width
  const y = 1 - (event.clientY - box.top) / box.height
  if (x < 0 || x > 1 || y < 0 || y > 1) return
  target[0] = x
  target[1] = y
}

function listen<T extends EventTarget>(on: T, type: string, handler: (event: never) => void, options?: AddEventListenerOptions) {
  on.addEventListener(type, handler as EventListener, options)
  cleanup.push(() => on.removeEventListener(type, handler as EventListener, options))
}

onMounted(() => {
  const el = canvas.value!

  const motionQuery = matchMedia('(prefers-reduced-motion: reduce)')
  reduced = motionQuery.matches
  listen(motionQuery, 'change', () => {
    reduced = motionQuery.matches
    update()
  })

  // Dark mode can follow the OS, or a class or data-theme on any ancestor.
  listen(matchMedia('(prefers-color-scheme: dark)'), 'change', themeChanged)
  const themeObserver = new MutationObserver(themeChanged)
  themeObserver.observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ['class', 'data-theme'] })
  cleanup.push(() => themeObserver.disconnect())

  // Nothing is drawn while the canvas is off screen or the tab is hidden.
  const viewObserver = new IntersectionObserver(([entry]) => {
    inView = entry?.isIntersecting ?? true
    update()
  })
  viewObserver.observe(el)
  cleanup.push(() => viewObserver.disconnect())
  listen(document, 'visibilitychange', update)

  const sizeObserver = new ResizeObserver(() => {
    if (!frame) draw(0)
  })
  sizeObserver.observe(el)
  cleanup.push(() => sizeObserver.disconnect())

  listen(window, 'pointermove', onPointerMove, { passive: true })

  // A GPU reset or too many contexts on the page can take the context away. Keep it, and rebuild when it returns.
  listen(el, 'webglcontextlost', (event: Event) => {
    event.preventDefault()
    stop()
    scene = undefined
  })
  listen(el, 'webglcontextrestored', build)

  build()
})

onBeforeUnmount(() => {
  stop()
  if (colorsChanged) cancelAnimationFrame(colorsChanged)
  for (const undo of cleanup) undo()
  scene?.dispose?.()
  scene = undefined
  // Browsers allow only a handful of live contexts, so give this one back now rather than when it is collected.
  ;(gl?.getExtension('WEBGL_lose_context') as WEBGL_lose_context | null | undefined)?.loseContext()
  gl = undefined
})

watch(() => [props.fragment, props.setup], build)
watch(() => [props.motion, props.speed], update)
watch(() => props.colors, () => readColors() && !frame && draw(0), { deep: true })
watch(
  () => [props.uniforms, props.maxPixelRatio],
  () => {
    if (!frame) draw(0)
  },
  { deep: true },
)

defineExpose({
  /** Draw a frame now, for a scene whose `setup` state changed while it was still. */
  redraw: () => draw(0),
  /** The canvas element. */
  canvas,
})
</script>

<template>
  <div class="er-shader-canvas" :data-state="failed ? 'fallback' : undefined">
    <canvas
      v-show="!failed"
      ref="canvas"
      class="er-shader-canvas-canvas"
      :role="label ? 'img' : undefined"
      :aria-label="label"
      :aria-hidden="label ? undefined : 'true'"
    />
    <div v-if="failed" class="er-shader-canvas-fallback">
      <slot name="fallback"><div class="er-shader-canvas-gradient" /></slot>
    </div>
    <span ref="probe" class="er-shader-canvas-probe" aria-hidden="true" />
  </div>
</template>

<style>
@layer components {
  .er-shader-canvas {
    position: relative;
    width: 100%;
    height: var(--er-shader-canvas-height, 100%);
    overflow: hidden;
    background: var(--er-background);
  }

  .er-shader-canvas-canvas,
  .er-shader-canvas-fallback,
  .er-shader-canvas-gradient {
    display: block;
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }

  .er-shader-canvas-gradient {
    background:
      radial-gradient(60% 80% at 20% 30%, color-mix(in oklab, var(--er-primary) 30%, transparent), transparent),
      radial-gradient(50% 70% at 80% 70%, color-mix(in oklab, var(--er-primary) 18%, transparent), transparent),
      var(--er-background);
  }

  .er-shader-canvas-probe {
    position: absolute;
    width: 0;
    height: 0;
    overflow: hidden;
    pointer-events: none;
  }
}
</style>
