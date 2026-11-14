import assert from 'node:assert/strict'
import { test } from 'node:test'
import { matchMentions } from '../../registry/ui/mention-input/match.ts'

const people = [
  { id: 'grace', label: 'Grace Hopper' },
  { id: 'alan', label: 'Alan Turing' },
  { id: 'kj', label: 'Katherine Johnson' },
]
const labels = (query: string) => matchMentions(people, query).map((item) => item.label)

test('matches at the start of a word come before matches inside one', () => {
  assert.deepEqual(labels('a'), ['Alan Turing', 'Grace Hopper', 'Katherine Johnson'])
  assert.deepEqual(labels('jo'), ['Katherine Johnson'])
  assert.deepEqual(labels('ACE'), ['Grace Hopper'])
})

test('an empty query gives everything, and the id counts too', () => {
  assert.equal(labels('').length, 3)
  assert.deepEqual(labels('kj'), ['Katherine Johnson'])
  assert.deepEqual(labels('zz'), [])
})
