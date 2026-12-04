import assert from 'node:assert/strict'
import { test } from 'node:test'
import { burst, seeded, step } from '../../registry/ui/confetti/particles.ts'

test('a seeded burst is the same every time', () => {
  assert.deepEqual(burst(0, 0, { count: 5 }, seeded(7)), burst(0, 0, { count: 5 }, seeded(7)))
  assert.notDeepEqual(burst(0, 0, { count: 5 }, seeded(7)), burst(0, 0, { count: 5 }, seeded(8)))
})

test('pieces leave upward within the spread, using the colours in turn', () => {
  const pieces = burst(100, 200, { count: 40, angle: 90, spread: 60, colors: ['red', 'blue'] }, seeded(1))
  assert.equal(pieces.length, 40)
  for (const piece of pieces) {
    const degrees = (Math.atan2(-piece.vy, piece.vx) * 180) / Math.PI
    assert.ok(degrees >= 60 && degrees <= 120, `fans between 60° and 120°, got ${degrees}`)
    assert.equal(piece.x, 100)
  }
  assert.deepEqual(pieces.slice(0, 3).map((piece) => piece.color), ['red', 'blue', 'red'])
})

test('gravity turns every piece round and brings it down', () => {
  const [piece] = burst(0, 0, { count: 1, spread: 0, speed: 10 }, seeded(3))
  step(piece!)
  assert.ok(piece!.y < 0, 'still rising after one step')
  for (let index = 0; index < 120; index++) step(piece!)
  assert.ok(piece!.vy > 0 && piece!.y > 0, 'falling and below where it started after two seconds')
})
