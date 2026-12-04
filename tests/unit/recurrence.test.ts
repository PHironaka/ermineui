import assert from 'node:assert/strict'
import { test } from 'node:test'
import { defaultRecurrence, describeRecurrence, occurrences, parseRRule, toRRule, weekdayPosition, type Recurrence } from '../../registry/ui/recurrence-picker/recurrence.ts'

const rule = (overrides: Partial<Recurrence>): Recurrence => ({ ...defaultRecurrence('2026-12-07'), ...overrides })

test('daily and every-other-day rules step by the interval', () => {
  assert.deepEqual(occurrences(rule({ frequency: 'daily' }), '2026-12-30', 3), ['2026-12-30', '2026-12-31', '2027-01-01'])
  assert.deepEqual(occurrences(rule({ frequency: 'daily', interval: 3 }), '2026-12-07', 3), ['2026-12-07', '2026-12-10', '2026-12-13'])
})

test('weekly rules list each chosen weekday, skip the days before the start, and count every other week from Monday', () => {
  // 9 December 2026 is a Wednesday: the Monday of that week is before the start.
  assert.deepEqual(occurrences(rule({ weekdays: [1, 3, 5] }), '2026-12-09', 4), ['2026-12-09', '2026-12-11', '2026-12-14', '2026-12-16'])
  assert.deepEqual(occurrences(rule({ weekdays: [0, 1], interval: 2 }), '2026-12-07', 4), ['2026-12-07', '2026-12-13', '2026-12-21', '2026-12-27'])
})

test('monthly rules skip months without the day, or follow the nth or last weekday', () => {
  assert.deepEqual(occurrences(rule({ frequency: 'monthly' }), '2027-01-31', 3), ['2027-01-31', '2027-03-31', '2027-05-31'])
  // 8 December 2026 is the second Tuesday.
  assert.deepEqual(occurrences(rule({ frequency: 'monthly', monthlyBy: 'weekday' }), '2026-12-08', 3), ['2026-12-08', '2027-01-12', '2027-02-09'])
  // 25 December 2026 is the last Friday; so is 29 January 2027.
  assert.equal(weekdayPosition('2026-12-25'), -1)
  assert.deepEqual(occurrences(rule({ frequency: 'monthly', monthlyBy: 'weekday' }), '2026-12-25', 3), ['2026-12-25', '2027-01-29', '2027-02-26'])
})

test('yearly rules skip 29 February in years without one', () => {
  assert.deepEqual(occurrences(rule({ frequency: 'yearly' }), '2028-02-29', 2), ['2028-02-29', '2032-02-29'])
})

test('an end date or a count stops the list', () => {
  assert.deepEqual(occurrences(rule({ frequency: 'daily', end: { type: 'on', date: '2026-12-09' } }), '2026-12-07', 10), ['2026-12-07', '2026-12-08', '2026-12-09'])
  assert.equal(occurrences(rule({ frequency: 'daily', end: { type: 'after', count: 4 } }), '2026-12-07', 10).length, 4)
  assert.deepEqual(occurrences(rule({}), 'not a date'), [])
})

test('describeRecurrence says the rule in words', () => {
  assert.equal(describeRecurrence(rule({ frequency: 'daily' }), '2026-12-07'), 'Every day')
  assert.equal(describeRecurrence(rule({ weekdays: [3, 1], interval: 2 }), '2026-12-07'), 'Every 2 weeks on Monday and Wednesday')
  assert.equal(describeRecurrence(rule({ weekdays: [1, 2, 3, 4, 5] }), '2026-12-07'), 'Every weekday, Monday to Friday')
  assert.equal(describeRecurrence(rule({ frequency: 'monthly', monthlyBy: 'weekday' }), '2026-12-08'), 'Every month on the second Tuesday')
  assert.equal(describeRecurrence(rule({ frequency: 'monthly', end: { type: 'after', count: 6 } }), '2026-12-14'), 'Every month on day 14, 6 times')
  assert.equal(describeRecurrence(rule({ frequency: 'yearly', end: { type: 'on', date: '2030-03-01' } }), '2026-12-14'), 'Every year on December 14, until Mar 1, 2030')
})

test('toRRule and parseRRule go there and back', () => {
  const cases: [Recurrence, string, string][] = [
    [rule({ weekdays: [3, 1], interval: 2, end: { type: 'on', date: '2027-03-01' } }), '2026-12-07', 'FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,WE;UNTIL=20270301'],
    [rule({ frequency: 'monthly', monthlyBy: 'weekday', end: { type: 'after', count: 5 } }), '2026-12-25', 'FREQ=MONTHLY;BYDAY=-1FR;COUNT=5'],
    [rule({ frequency: 'yearly' }), '2026-12-14', 'FREQ=YEARLY;BYMONTH=12;BYMONTHDAY=14'],
  ]
  for (const [value, start, expected] of cases) {
    assert.equal(toRRule(value, start), expected)
    const back = parseRRule(`RRULE:${expected}`)!
    assert.equal(toRRule(back, start), expected)
  }
  assert.equal(parseRRule('FREQ=HOURLY'), null)
  assert.equal(parseRRule('FREQ=WEEKLY;INTERVAL=0'), null)
  assert.equal(parseRRule('FREQ=MONTHLY;BYDAY=MO,TU'), null)
})
