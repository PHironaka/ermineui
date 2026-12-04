import assert from 'node:assert/strict'
import { test } from 'node:test'
import { guessLevel, parseAnsi, stripAnsi } from '../../registry/ui/log-viewer/ansi.ts'

test('parseAnsi splits a line by colour and weight, and resets', () => {
  assert.deepEqual(parseAnsi('\x1b[32m✓\x1b[0m built in \x1b[1m2.1s\x1b[22m'), [
    { text: '✓', color: 'green' },
    { text: ' built in ' },
    { text: '2.1s', bold: true },
  ])
  assert.deepEqual(parseAnsi('\x1b[1;91mERROR\x1b[39m still bold\x1b[m done'), [
    { text: 'ERROR', bold: true, color: 'red' },
    { text: ' still bold', bold: true },
    { text: ' done' },
  ])
})

test('parseAnsi reads past 256-colour, true-colour and non-colour escapes', () => {
  assert.deepEqual(parseAnsi('\x1b[38;5;208morange\x1b[38;2;1;2;3;4munder\x1b[0m\x1b[2K\x1b]0;title\x07 end'), [
    { text: 'orange' },
    { text: 'under', underline: true },
    { text: ' end' },
  ])
  assert.deepEqual(parseAnsi('plain'), [{ text: 'plain' }])
  assert.deepEqual(parseAnsi(''), [])
})

test('stripAnsi leaves the text only', () => {
  assert.equal(stripAnsi('\x1b[33mwarn\x1b[0m: \x1b[4mdisk\x1b[24m low'), 'warn: disk low')
})

test('guessLevel reads the usual words', () => {
  assert.equal(guessLevel('2026-12-03T10:00:00Z ERROR db timeout'), 'error')
  assert.equal(guessLevel('[warn] retrying'), 'warn')
  assert.equal(guessLevel('level=debug msg=tick'), 'debug')
  assert.equal(guessLevel('\x1b[36mINFO\x1b[0m ready'), 'info')
  assert.equal(guessLevel('GET /health 200'), undefined)
  assert.equal(guessLevel('terrorist'), undefined, 'whole words only')
})
