import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isValidGtin } from '../../registry/ui/barcode-scanner/codes.ts'

test('isValidGtin checks the last digit of product numbers', () => {
  assert.ok(isValidGtin('4006381333931'), 'EAN-13')
  assert.ok(isValidGtin('036000291452'), 'UPC-A')
  assert.ok(isValidGtin('96385074'), 'EAN-8')
  assert.ok(isValidGtin('400 6381 33393-1'), 'spaces and dashes')
  assert.ok(!isValidGtin('4006381333932'), 'wrong check digit')
  assert.ok(!isValidGtin('4006383133931'), 'two digits swapped')
  assert.ok(!isValidGtin('12345'), 'wrong length')
  assert.ok(!isValidGtin('abcdefghijklm'))
})
