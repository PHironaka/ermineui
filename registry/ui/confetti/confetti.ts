import { burst, step, type BurstOptions, type Particle } from './particles'

export interface ConfettiOptions extends BurstOptions {
  /** Where it bursts from: an element (its middle), a point in the window in pixels, or the bottom middle of the window when left out. */
  origin?: Element | { x: number; y: number }
  /** How long the pieces stay, in milliseconds, before they are cleared away. */
  duration?: number
  /** Fire even for readers who ask for less motion. Off by default: they get nothing. */
  ignoreReducedMotion?: boolean
}

/** The chart colours of the theme in use, as the browser resolved them, so confetti matches light or dark. */
function themeColors(): string[] {
  const probe = document.createElement('span')
  probe.style.display = 'none'
  document.body.append(probe)
  const colors = Array.from({ length: 8 }, (_, index) => {
    probe.style.color = `var(--er-chart-${index + 1})`
    return getComputedStyle(probe).color
  }).filter((color) => color && color !== 'rgba(0, 0, 0, 0)')
  probe.remove()
  return colors
}

/**
 * Throws a burst of confetti over the page from a point, on a canvas that removes itself when done.
 * Does nothing (and resolves at once) for readers who ask for less motion, so it must never be the only sign that something worked.
 * Resolves when the last piece has gone.
 */
export function confetti(options: ConfettiOptions = {}): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve()
  if (!options.ignoreReducedMotion && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return Promise.resolve()

  let x = window.innerWidth / 2
  let y = window.innerHeight
  const { origin } = options
  if (origin instanceof Element) {
    const box = origin.getBoundingClientRect()
    x = box.left + box.width / 2
    y = box.top + box.height / 2
  } else if (origin) {
    ;({ x, y } = origin)
  }
  const colors = options.colors ?? themeColors()
  const particles: Particle[] = burst(x, y, { ...options, colors: colors.length ? colors : undefined })
  const duration = options.duration ?? 2800

  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.className = 'er-confetti-canvas'
  Object.assign(canvas.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: 'var(--er-z-toast, 100)' })
  document.body.append(canvas)
  const context = canvas.getContext('2d')
  if (!context) {
    canvas.remove()
    return Promise.resolve()
  }

  const resize = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = window.innerWidth * ratio
    canvas.height = window.innerHeight * ratio
    context.setTransform(ratio, 0, 0, ratio, 0, 0)
  }
  resize()
  window.addEventListener('resize', resize)

  return new Promise((resolve) => {
    const started = performance.now()
    let last = started
    const draw = (now: number) => {
      const steps = Math.min(4, (now - last) / (1000 / 60))
      last = now
      const age = (now - started) / duration
      context.clearRect(0, 0, window.innerWidth, window.innerHeight)
      // Everything fades over the last quarter, so nothing just vanishes.
      context.globalAlpha = Math.max(0, Math.min(1, (1 - age) * 4))
      for (const piece of particles) {
        step(piece, steps)
        if (piece.y > window.innerHeight + 20) continue
        context.save()
        context.translate(piece.x, piece.y)
        context.rotate(piece.angle)
        context.scale(1, Math.cos(piece.tilt))
        context.fillStyle = piece.color
        if (piece.shape === 'circle') {
          context.beginPath()
          context.arc(0, 0, piece.size / 2.5, 0, Math.PI * 2)
          context.fill()
        } else {
          const width = piece.shape === 'strip' ? piece.size / 3 : piece.size / 1.5
          context.fillRect(-width / 2, -piece.size / 2, width, piece.size)
        }
        context.restore()
      }
      if (age < 1 && particles.some((piece) => piece.y <= window.innerHeight + 20)) requestAnimationFrame(draw)
      else {
        window.removeEventListener('resize', resize)
        canvas.remove()
        resolve()
      }
    }
    requestAnimationFrame(draw)
  })
}
