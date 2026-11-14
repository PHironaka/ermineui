import assert from 'node:assert/strict'
import { test } from 'node:test'
import { relativeTime } from '../../registry/ui/relative-time/relative.ts'

const now = Date.UTC(2026, 10, 14, 12, 0, 0)
const ago = (ms: number) => relativeTime(now - ms, now).text

test('picks the unit that reads naturally', () => {
  assert.equal(ago(10_000), 'now')
  assert.equal(ago(50_000), '1 minute ago')
  assert.equal(ago(3 * 60_000), '3 minutes ago')
  assert.equal(ago(2 * 3600_000), '2 hours ago')
  assert.equal(ago(26 * 3600_000), 'yesterday')
  assert.equal(ago(3 * 86400_000), '3 days ago')
  assert.equal(ago(9 * 86400_000), 'last week')
  assert.equal(ago(70 * 86400_000), '2 months ago')
  assert.equal(ago(800 * 86400_000), '2 years ago')
})

test('works forwards in time, in other styles and locales', () => {
  assert.equal(relativeTime(now + 5 * 60_000, now).text, 'in 5 minutes')
  assert.equal(relativeTime(now - 86400_000 * 1.2, now, { numeric: 'always' }).text, '1 day ago')
  assert.equal(relativeTime(now - 3 * 60_000, now, { locale: 'fr' }).text, 'il y a 3 minutes')
  assert.equal(relativeTime('not a date', now).text, '')
})

test('says when the words will next change', () => {
  // 3 minutes ago becomes "4 minutes ago" when it rounds up, half a minute later.
  const { refreshIn } = relativeTime(now - 3 * 60_000, now)
  assert.ok(refreshIn > 29_000 && refreshIn <= 31_000, String(refreshIn))
  const later = relativeTime(now - 3 * 60_000 - refreshIn, now).text
  assert.equal(later, '4 minutes ago')
  // "now" lasts until 45 seconds.
  assert.equal(relativeTime(now - 40_000, now).refreshIn, 5_000)
})
