import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chartRange, conflicts, daysBetween, moveTask, resizeTask, shiftDate, taskLength, type GanttTask } from '../../registry/ui/gantt/schedule.ts'

const design: GanttTask = { id: 'a', name: 'Design', start: '2026-12-01', end: '2026-12-05' }
const build: GanttTask = { id: 'b', name: 'Build', start: '2026-12-06', end: '2026-12-20', dependsOn: ['a'] }
const launch: GanttTask = { id: 'c', name: 'Launch', start: '2027-01-04', end: '2027-01-04', milestone: true, dependsOn: ['b'] }

test('dates shift across months and years, and day counts include both ends', () => {
  assert.equal(shiftDate('2026-12-31', 1), '2027-01-01')
  assert.equal(daysBetween('2026-12-01', '2026-12-05'), 4)
  assert.equal(daysBetween('2026-12-05', '2026-12-01'), -4)
  assert.equal(taskLength(design), 5)
  assert.equal(taskLength(launch), 1)
})

test('chartRange covers every task with padding either side', () => {
  assert.deepEqual(chartRange([build, design, launch], 2), { start: '2026-11-29', end: '2027-01-06', days: 39 })
  assert.deepEqual(chartRange([]), { start: '', end: '', days: 0 })
})

test('moving keeps the length; resizing never goes under one day', () => {
  assert.deepEqual(moveTask(design, 3), { ...design, start: '2026-12-04', end: '2026-12-08' })
  assert.equal(resizeTask(design, 'end', 2).end, '2026-12-07')
  assert.equal(resizeTask(design, 'end', -10).end, '2026-12-01')
  assert.equal(resizeTask(design, 'start', 10).start, '2026-12-05')
  assert.deepEqual(resizeTask(launch, 'end', 1), { ...launch, start: '2027-01-05', end: '2027-01-05' })
})

test('conflicts lists tasks that start before what they depend on has finished', () => {
  assert.equal(conflicts([design, build, launch]).size, 0)
  const early = moveTask(build, -1)
  assert.deepEqual([...conflicts([design, early, launch])], [['b', ['Design']]])
})
