import assert from 'node:assert/strict'
import { test } from 'node:test'
import { matchesHash, sha256 } from '../../registry/ui/password-gate/hash.ts'

test('sha256 gives the standard hex digest', async () => {
  assert.equal(await sha256(''), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855')
  assert.equal(await sha256('ermine'), '00f696866aa96b69456c70bd7583fac04ae60fbb064e9b710c8ada51b9293010')
})

test('matchesHash accepts only the password, and tolerates an uppercase or padded hash', async () => {
  const verify = matchesHash('  00F696866AA96B69456C70BD7583FAC04AE60FBB064E9B710C8ADA51B9293010\n')
  assert.equal(await verify('ermine'), true)
  assert.equal(await verify('Ermine'), false)
  assert.equal(await verify(''), false)
})
