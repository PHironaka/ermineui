import assert from 'node:assert/strict'
import { test } from 'node:test'
import { auditCsv, csvField, dayOf, withDayHeadings, type AuditEvent } from '../../registry/blocks/audit-log/audit.ts'

const event = (id: string, at: string, summary = 'did a thing'): AuditEvent => ({ id, at, actor: { name: 'Ada' }, action: 'thing.done', category: 'Things', summary })

test('csvField quotes what needs quoting and keeps formulas as text', () => {
  assert.equal(csvField('plain'), 'plain')
  assert.equal(csvField('a, b'), '"a, b"')
  assert.equal(csvField('say "hi"'), '"say ""hi"""')
  assert.equal(csvField('two\nlines'), '"two\nlines"')
  assert.equal(csvField('=SUM(A1:A9)'), "'=SUM(A1:A9)")
  assert.equal(csvField('-1'), "'-1")
  assert.equal(csvField(undefined), '')
  assert.equal(csvField({ a: 1 }), '"{""a"":1}"')
})

test('auditCsv writes a heading and one CRLF line per event', () => {
  const csv = auditCsv([event('1', '2026-12-03T10:00:00Z', 'removed "Gus", for now')])
  const lines = csv.split('\r\n')
  assert.equal(lines.length, 3)
  assert.ok(lines[0]!.startsWith('time,actor,'))
  assert.equal(lines[1], '2026-12-03T10:00:00Z,Ada,,thing.done,Things,"Ada removed ""Gus"", for now",,,,,info')
  assert.equal(lines[2], '')
})

test('withDayHeadings sorts newest first and heads each day, in the time zone asked for', () => {
  const rows = withDayHeadings([event('a', '2026-12-02T23:30:00Z'), event('b', '2026-12-03T08:00:00Z'), event('c', '2026-12-03T01:00:00Z')])
  assert.deepEqual(
    rows.map((row) => ('day' in row ? row.day : row.event.id)),
    ['2026-12-03', 'b', 'c', '2026-12-02', 'a'],
  )
  assert.equal(dayOf('2026-12-03T01:00:00Z', 'America/Los_Angeles'), '2026-12-02')
})
