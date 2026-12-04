/** One piece of confetti. Positions are in CSS pixels, speeds in pixels per sixtieth of a second. */
export interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  /** Turned by this much, in radians. */
  angle: number
  spin: number
  /** Turning over: makes a flat piece flicker as it falls. */
  tilt: number
  size: number
  color: string
  shape: 'square' | 'strip' | 'circle'
}

export interface BurstOptions {
  /** How many pieces. */
  count?: number
  /** Direction of the burst in degrees: 90 is straight up, 0 is to the right. */
  angle?: number
  /** How wide the burst fans out, in degrees. */
  spread?: number
  /** Starting speed. */
  speed?: number
  colors?: readonly string[]
}

const SHAPES: Particle['shape'][] = ['square', 'strip', 'circle']

/** Pieces leaving one point together. `random` is Math.random by default; pass a seeded one to get the same burst every time. */
export function burst(x: number, y: number, options: BurstOptions = {}, random: () => number = Math.random): Particle[] {
  const { count = 80, angle = 90, spread = 70, speed = 14, colors = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4'] } = options
  return Array.from({ length: count }, (_, index) => {
    const direction = ((angle + (random() - 0.5) * spread) * Math.PI) / 180
    const velocity = speed * (0.55 + random() * 0.55)
    return {
      x,
      y,
      vx: Math.cos(direction) * velocity,
      // Up the screen is negative y.
      vy: -Math.sin(direction) * velocity,
      angle: random() * Math.PI * 2,
      spin: (random() - 0.5) * 0.4,
      tilt: random() * Math.PI * 2,
      size: 6 + random() * 5,
      color: colors[index % colors.length]!,
      shape: SHAPES[Math.floor(random() * SHAPES.length)]!,
    }
  })
}

/** Moves a piece on by `steps` sixtieths of a second: air slows it, gravity pulls it down, and it turns. */
export function step(particle: Particle, steps = 1): void {
  const drag = Math.pow(0.97, steps)
  particle.vx *= drag
  particle.vy = particle.vy * drag + 0.35 * steps
  particle.x += particle.vx * steps
  particle.y += particle.vy * steps
  particle.angle += particle.spin * steps
  particle.tilt += 0.1 * steps
}

/** A tiny seeded random number generator (mulberry32), for bursts that look the same every time. */
export function seeded(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let value = state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}
