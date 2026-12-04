import assert from 'node:assert/strict'
import { test } from 'node:test'
import { invoiceTotals } from '../../registry/blocks/invoice/invoice.ts'
import { sampleInvoice } from '../../registry/blocks/invoice/sample-data.ts'

test('invoiceTotals takes the discount off before tax, then what was paid', () => {
  assert.deepEqual(invoiceTotals({ lines: [{ description: 'a', quantity: 3, unitPrice: 0.1 }, { description: 'b', quantity: 1, unitPrice: 0.2 }] }), {
    subtotal: 0.5,
    discount: 0,
    tax: 0,
    total: 0.5,
    paid: 0,
    balance: 0.5,
  })
  // 6400 + 84 × 22.50 + 49 + 6 × 95 = 8909; less 250 = 8659; tax at 10.25% = 887.5475 → 887.55.
  assert.deepEqual(invoiceTotals(sampleInvoice), { subtotal: 8909, discount: 250, tax: 887.55, total: 9546.55, paid: 2000, balance: 7546.55 })
})

test('a discount never goes past the subtotal, and overpaying leaves nothing due', () => {
  const lines = [{ description: 'a', quantity: 1, unitPrice: 100 }]
  assert.equal(invoiceTotals({ lines, discount: 500 }).total, 0)
  assert.equal(invoiceTotals({ lines, paid: 150 }).balance, 0)
})
