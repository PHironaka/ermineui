/** When each part of an intro happens, in ms from when the pictures are ready. */
export interface IntroTimeline {
  /** When each picture comes in. */
  starts: number[]
  /** When the last picture fills the screen, or they all shrink away. */
  finale: number
  /** When the intro starts to leave, uncovering the page. */
  exit: number
  /** When it has gone. */
  end: number
}

export interface IntroTiming {
  count: number
  /** Time between one picture and the next. */
  interval: number
  /** How long the last picture holds before the finale. */
  hold: number
  /** How long the finale takes. */
  finale: number
  /** How long the intro takes to leave. */
  exit: number
}

export function introTimeline({ count, interval, hold, finale, exit }: IntroTiming): IntroTimeline {
  const starts = Array.from({ length: count }, (_, index) => index * interval)
  const finaleAt = count ? starts[count - 1]! + hold : 0
  const exitAt = finaleAt + (count ? finale : 0)
  return { starts, finale: finaleAt, exit: exitAt, end: exitAt + exit }
}

/** A spot for a picture, as percentages of the screen, and a tilt in degrees. */
export interface IntroSpot {
  x: number
  y: number
  turn: number
}

/** A tiny seeded random number generator (mulberry32). */
function seeded(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let value = state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Spots for pictures scattered over the screen. Each one goes in a different cell of a loose grid,
 * taken in a shuffled order, so they spread out instead of piling up, and none sits dead centre,
 * where the text goes, except the last, which is the one that fills the screen.
 */
export function introSpots(count: number, seed = 1): IntroSpot[] {
  const random = seeded(seed)
  const columns = 3
  const rows = 3
  // The eight cells around the middle one.
  const cells = Array.from({ length: columns * rows }, (_, index) => index).filter((index) => index !== 4)
  for (let index = cells.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1))
    ;[cells[index], cells[other]] = [cells[other]!, cells[index]!]
  }
  return Array.from({ length: count }, (_, index) => {
    if (index === count - 1) return { x: 50, y: 50, turn: 0 }
    const cell = cells[index % cells.length]!
    const column = cell % columns
    const row = Math.floor(cell / columns)
    // Somewhere in the middle 60% of the cell.
    const x = ((column + 0.2 + random() * 0.6) / columns) * 100
    const y = ((row + 0.2 + random() * 0.6) / rows) * 100
    return { x, y, turn: (random() * 2 - 1) * 6 }
  })
}
