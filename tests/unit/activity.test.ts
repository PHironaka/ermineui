import assert from 'node:assert/strict'
import { test } from 'node:test'
import { activityLayout, shiftDate } from '../../registry/ui/activity-calendar/layout.ts'

test('lays out whole weeks ending on the given day, each column starting on the week start', () => {
  // 14 November 2026 is a Saturday.
  const layout = activityLayout({}, '2026-11-14', 2)
  assert.equal(layout.days.length, 14)
  assert.equal(layout.weeks, 2)
  assert.deepEqual(layout.days[0], { date: '2026-11-01', count: 0, level: 0, week: 0, row: 0 })
  assert.deepEqual(layout.days.at(-1), { date: '2026-11-14', count: 0, level: 0, week: 1, row: 6 })

  // Starting weeks on Monday pushes the first day (a Sunday) to the bottom row of an extra column.
  const monday = activityLayout({}, '2026-11-14', 2, 1)
  assert.equal(monday.weeks, 3)
  assert.deepEqual([monday.days[0]!.week, monday.days[0]!.row], [0, 6])
})

test('levels are quarters of the busiest day, and junk counts are none', () => {
  const layout = activityLayout({ '2026-11-10': 8, '2026-11-11': 1, '2026-11-12': 4, '2026-11-13': -3, '2026-11-14': Number.NaN }, '2026-11-14', 1)
  const level = (date: string) => layout.days.find((day) => day.date === date)!.level
  assert.deepEqual([level('2026-11-10'), level('2026-11-11'), level('2026-11-12'), level('2026-11-13'), level('2026-11-14')], [4, 1, 2, 0, 0])
  assert.equal(layout.total, 13)
  assert.equal(layout.max, 8)
})

test('months are labelled where they begin, without crowding', () => {
  const layout = activityLayout({}, '2026-11-14', 53)
  const names = layout.months.map((month) => `${month.year}-${month.month + 1}`)
  assert.equal(names[0], '2025-11')
  assert.equal(names.at(-1), '2026-11')
  assert.equal(names.length, 13)
  for (let index = 1; index < layout.months.length; index++) assert.ok(layout.months[index]!.week - layout.months[index - 1]!.week >= 3)
})

test('shiftDate crosses months, years and clock changes', () => {
  assert.equal(shiftDate('2026-12-31', 1), '2027-01-01')
  assert.equal(shiftDate('2026-03-29', -7), '2026-03-22')
})
