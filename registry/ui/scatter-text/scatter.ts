/** Where one letter goes when the text scatters: an offset from its own place, in px, and a turn in degrees. */
export interface Scatter {
  x: number
  y: number
  turn: number
  /** When it moves, from 0 (first) to 1 (last), as a share of the whole stagger. */
  order: number
}

/** The space letters scatter over, in the same coordinates as their positions: the viewport, or a box on the page. */
export interface Area {
  left?: number
  top?: number
  width: number
  height: number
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
 * Gives each letter, whose centre on screen is in `centers`, a random spot somewhere in `area` (the
 * viewport, or a box) and the offset that takes it there. Aiming at a spot inside the area, rather than a
 * random distance, keeps letters spread over the whole of it without flying off its edges.
 */
export function scatterOffsets(centers: readonly Point[], area: Area, options: ScatterOptions = {}): Scatter[] {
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
  const marginX = Math.min(48, area.width * 0.08)
  const marginY = Math.min(48, area.height * 0.08)
  return centers.map((center, index) => {
    const spotX = (area.left ?? 0) + marginX + random() * Math.max(0, area.width - marginX * 2)
    const spotY = (area.top ?? 0) + marginY + random() * Math.max(0, area.height - marginY * 2)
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
 * Splits the text in two and sends each half straight out sideways: the first half of the words to the left
 * edge of `area`, the rest to the right edge, each stopping `margin` px inside it (with an odd count the
 * middle word goes left). Every letter of a half gets the same offset, so it stays in one piece, words and
 * the spaces between them. `spread` scales the distance: above 1 the halves go past the edges, out of sight.
 */
export function splitOffsets(letters: readonly LetterBox[], area: Pick<Area, 'left' | 'width'>, options: { margin?: number; spread?: number } = {}): Scatter[] {
  const { margin = 24, spread = 1 } = options
  const areaLeft = area.left ?? 0
  const words = new Set(letters.map((letter) => letter.word)).size
  const half = (word: number) => (word < Math.ceil(words / 2) ? 0 : 1)
  const extents = new Map<number, { left: number; right: number }>()
  for (const letter of letters) {
    const extent = extents.get(half(letter.word))
    extents.set(half(letter.word), extent ? { left: Math.min(extent.left, letter.left), right: Math.max(extent.right, letter.right) } : { left: letter.left, right: letter.right })
  }
  return letters.map((letter) => {
    const extent = extents.get(half(letter.word))!
    const x = half(letter.word) === 0 ? areaLeft + margin - extent.left : areaLeft + area.width - margin - extent.right
    return { x: x * spread, y: 0, turn: 0, order: 0 }
  })
}
