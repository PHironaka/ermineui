import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatOffset, timeZoneList, timeZoneOffset } from '../../registry/ui/timezone-select/zones.ts'

const winter = new Date('2026-01-15T12:00:00Z')
const summer = new Date('2026-07-15T12:00:00Z')

test('timeZoneOffset follows daylight saving and half-hour zones', () => {
  assert.equal(timeZoneOffset('UTC', winter), 0)
  assert.equal(timeZoneOffset('America/New_York', winter), -300)
  assert.equal(timeZoneOffset('America/New_York', summer), -240)
  assert.equal(timeZoneOffset('Asia/Kolkata', winter), 330)
  assert.equal(timeZoneOffset('Asia/Kathmandu', winter), 345)
  assert.ok(Number.isNaN(timeZoneOffset('Not/A_Zone', winter)))
})

test('formatOffset writes hours, and minutes only when there are some', () => {
  assert.equal(formatOffset(0), 'GMT')
  assert.equal(formatOffset(-300), 'GMT-5')
  assert.equal(formatOffset(330), 'GMT+5:30')
  assert.equal(formatOffset(-570), 'GMT-9:30')
})

test('timeZoneList puts UTC first, then west to east, and skips unknown names and repeats', () => {
  const list = timeZoneList(winter, ['Asia/Tokyo', 'UTC', 'America/Los_Angeles', 'Europe/London', 'Bogus/Zone', 'Asia/Tokyo', 'America/Argentina/Buenos_Aires'])
  assert.deepEqual(
    list.map((entry) => entry.id),
    ['UTC', 'America/Los_Angeles', 'America/Argentina/Buenos_Aires', 'Europe/London', 'Asia/Tokyo'],
  )
  assert.deepEqual(list[2], { id: 'America/Argentina/Buenos_Aires', city: 'Buenos Aires', region: 'America', offset: -180 })
  assert.equal(list[0]!.region, '')
  assert.ok(timeZoneList(winter).length > 300, 'every zone the runtime knows')
  // Old names some browsers list come out under their new ones, once.
  assert.deepEqual(
    timeZoneList(winter, ['Asia/Calcutta', 'Asia/Kolkata', 'Europe/Kiev']).map((entry) => entry.id),
    ['Europe/Kyiv', 'Asia/Kolkata'],
  )
})
