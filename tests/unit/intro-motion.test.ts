import assert from 'node:assert/strict'
import { test } from 'node:test'
import { scatterOffsets, splitOffsets, splitText } from '../../registry/ui/scatter-text/scatter.ts'
import { introSpots, introTimeline } from '../../registry/ui/intro-sequence/timeline.ts'

const viewport = { width: 1200, height: 800 }
const row = (count: number) => Array.from({ length: count }, (_, index) => ({ x: 400 + index * 30, y: 300 }))

test('text splits into words of whole characters, spaces collapsed', () => {
  assert.deepEqual(splitText('  Hi   there '), [['H', 'i'], ['t', 'h', 'e', 'r', 'e']])
  assert.deepEqual(splitText('Two words', 'word'), [['Two'], ['words']])
  // An accented letter written as two code points, and an emoji with a skin tone, each stay one piece.
  assert.deepEqual(splitText('é👋🏽'), [['é', '👋🏽']])
  assert.deepEqual(splitText('   '), [])
})

test('every letter is sent to a spot inside the viewport, clear of its edges', () => {
  const centers = row(20)
  const scatters = scatterOffsets(centers, viewport, { seed: 4 })
  scatters.forEach((scatter, index) => {
    const x = centers[index]!.x + scatter.x
    const y = centers[index]!.y + scatter.y
    assert.ok(x >= 48 && x <= viewport.width - 48, `x ${x} on screen`)
    assert.ok(y >= 48 && y <= viewport.height - 48, `y ${y} on screen`)
    assert.ok(Math.abs(scatter.turn) <= 60)
  })
})

test('the same seed scatters the same way; spread scales the distance', () => {
  const centers = row(8)
  assert.deepEqual(scatterOffsets(centers, viewport, { seed: 2 }), scatterOffsets(centers, viewport, { seed: 2 }))
  assert.notDeepEqual(scatterOffsets(centers, viewport, { seed: 2 }), scatterOffsets(centers, viewport, { seed: 3 }))
  const full = scatterOffsets(centers, viewport, { seed: 2 })
  const half = scatterOffsets(centers, viewport, { seed: 2, spread: 0.5 })
  half.forEach((scatter, index) => assert.ok(Math.abs(scatter.x - full[index]!.x / 2) < 1e-9))
})

test('order says which letters move first', () => {
  const orders = (order: 'start' | 'end' | 'center' | 'random') => scatterOffsets(row(5), viewport, { order }).map((scatter) => scatter.order)
  assert.deepEqual(orders('start'), [0, 0.25, 0.5, 0.75, 1])
  assert.deepEqual(orders('end'), [1, 0.75, 0.5, 0.25, 0])
  assert.deepEqual(orders('center'), [1, 0.5, 0, 0.5, 1])
  // Random: a shuffle, so each letter still has a moment of its own.
  assert.deepEqual([...orders('random')].sort(), [0, 0.25, 0.5, 0.75, 1])
  assert.deepEqual(scatterOffsets(row(1), viewport).map((scatter) => scatter.order), [0])
})

test('split sends whole words to opposite edges of the area, without turning', () => {
  // "Mara" from 500 to 600, "Okafor" from 620 to 760, in a box from 100 to 1300: Mara's left edge ends at
  // 124, Okafor's right edge at 1276.
  const letters = [
    { left: 500, right: 525, word: 0 },
    { left: 575, right: 600, word: 0 },
    { left: 620, right: 650, word: 1 },
    { left: 730, right: 760, word: 1 },
  ]
  const offsets = splitOffsets(letters, { left: 100, width: 1200 }, { margin: 24 })
  assert.deepEqual(offsets.map((offset) => offset.x), [-376, -376, 516, 516])
  assert.ok(offsets.every((offset) => offset.y === 0 && offset.turn === 0 && offset.order === 0))
  // Four words: the first two go left together and the last two right, each pair in one piece.
  const four = [
    { left: 100, right: 200, word: 0 },
    { left: 220, right: 300, word: 1 },
    { left: 320, right: 400, word: 2 },
    { left: 420, right: 500, word: 3 },
  ]
  assert.deepEqual(splitOffsets(four, { width: 1000 }, { margin: 0 }).map((offset) => offset.x), [-100, -100, 500, 500])
  // Spread past 1 takes them further, out of sight.
  assert.deepEqual(splitOffsets(letters, { left: 100, width: 1200 }, { margin: 24, spread: 2 }).map((offset) => offset.x), [-752, -752, 1032, 1032])
})

test('an intro brings the pictures in at even steps, then holds, fills and leaves', () => {
  const timeline = introTimeline({ count: 4, interval: 250, hold: 500, finale: 900, exit: 800 })
  assert.deepEqual(timeline.starts, [0, 250, 500, 750])
  assert.equal(timeline.finale, 1250)
  assert.equal(timeline.exit, 2150)
  assert.equal(timeline.end, 2950)
  // No pictures: nothing to wait for but the exit.
  assert.deepEqual(introTimeline({ count: 0, interval: 250, hold: 500, finale: 900, exit: 800 }), { starts: [], finale: 0, exit: 0, end: 800 })
})

test('scattered pictures spread over the screen, keep out of the middle, and the last lands in it', () => {
  const spots = introSpots(9, 5)
  assert.deepEqual(spots.at(-1), { x: 50, y: 50, turn: 0 })
  const cells = new Set(
    spots.slice(0, -1).map((spot) => {
      assert.ok(spot.x > 0 && spot.x < 100 && spot.y > 0 && spot.y < 100)
      const cell = Math.floor(spot.x / (100 / 3)) + 3 * Math.floor(spot.y / (100 / 3))
      assert.notEqual(cell, 4, 'not in the middle cell')
      return cell
    }),
  )
  assert.equal(cells.size, 8, 'eight pictures, eight different cells')
  assert.deepEqual(introSpots(6, 5), introSpots(6, 5))
})
