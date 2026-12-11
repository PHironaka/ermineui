/** Where one letter goes when the text scatters: an offset from its own place, in px, and a turn in degrees. */
export interface Scatter {
  x: number
  y: number
  turn: number
  /** When it moves, from 0 (first) to 1 (last), as a share of the whole stagger. */
  order: number
}

export interface Point {
  x: number
  y: number
}

export type ScatterOrder = 'random' | 'start' | 'end' | 'center'

export interface ScatterOptions {
  /** How far towards its random spot each letter goes: 1 is all the way, 0.3 a third of the way. */
  spread?: number
  /** The most a letter turns, either way, in degrees. */
  rotate?: number
  /** Which letters move first. */
  order?: ScatterOrder
  /** The same seed gives the same scatter every time, so a page looks the same on each visit. */
  seed?: number
}

/** A tiny seeded random number generator (mulberry32). */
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

/**
 * Splits text into words, and each word into the characters a reader sees (so an emoji or an accented
 * letter made of two code points stays whole). Runs of spaces collapse, as they do in HTML.
 */
export function splitText(text: string, by: 'letter' | 'word' = 'letter'): string[][] {
  const words = text.trim().split(/\s+/).filter(Boolean)
  if (by === 'word') return words.map((word) => [word])
  const Segmenter = (Intl as { Segmenter?: typeof Intl.Segmenter }).Segmenter
  const segmenter = Segmenter ? new Segmenter(undefined, { granularity: 'grapheme' }) : undefined
  return words.map((word) => (segmenter ? Array.from(segmenter.segment(word), (part) => part.segment) : Array.from(word)))
}

/**
 * Gives each letter, whose centre on screen is in `centers`, a random spot somewhere in the viewport
 * and the offset that takes it there. Aiming at a spot inside the viewport, rather than a random
 * distance, keeps letters spread over the whole page without flying off its edges.
 */
export function scatterOffsets(centers: readonly Point[], viewport: { width: number; height: number }, options: ScatterOptions = {}): Scatter[] {
  const { spread = 1, rotate = 60, order = 'random', seed = 1 } = options
  const random = seeded(seed)
  const count = centers.length
  const last = Math.max(1, count - 1)
  const middle = (count - 1) / 2
  // A shuffled rank for 'random', so every letter still gets its own moment.
  const shuffled = Array.from({ length: count }, (_, index) => index)
  for (let index = count - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1))
    ;[shuffled[index], shuffled[other]] = [shuffled[other]!, shuffled[index]!]
  }
  // Letters keep a margin from the edges, so even a wide one lands wholly on screen.
  const marginX = Math.min(48, viewport.width * 0.08)
  const marginY = Math.min(48, viewport.height * 0.08)
  return centers.map((center, index) => {
    const spotX = marginX + random() * Math.max(0, viewport.width - marginX * 2)
    const spotY = marginY + random() * Math.max(0, viewport.height - marginY * 2)
    const turn = (random() * 2 - 1) * rotate
    const rank =
      order === 'start'
        ? index / last
        : order === 'end'
          ? 1 - index / last
          : order === 'center'
            ? count > 1
              ? Math.abs(index - middle) / Math.max(1, middle)
              : 0
            : shuffled[index]! / last
    return { x: (spotX - center.x) * spread, y: (spotY - center.y) * spread, turn, order: count > 1 ? rank : 0 }
  })
}

/** One letter on screen: its box, and which word it belongs to. */
export interface LetterBox {
  left: number
  right: number
  word: number
}

/**
 * Sends whole words straight out sideways, each in the other direction from the one before it: the first
 * to the left, the second to the right, and so on. Every letter of a word gets the same offset, so the word
 * stays in one piece, and each goes just far enough to clear its edge of the viewport by `margin` px.
 */
export function splitOffsets(letters: readonly LetterBox[], viewport: { width: number }, margin = 24): Scatter[] {
  const extents = new Map<number, { left: number; right: number }>()
  for (const letter of letters) {
    const extent = extents.get(letter.word)
    extents.set(letter.word, extent ? { left: Math.min(extent.left, letter.left), right: Math.max(extent.right, letter.right) } : { left: letter.left, right: letter.right })
  }
  return letters.map((letter) => {
    const extent = extents.get(letter.word)!
    const x = letter.word % 2 === 0 ? -(extent.right + margin) : viewport.width - extent.left + margin
    return { x, y: 0, turn: 0, order: 0 }
  })
}
