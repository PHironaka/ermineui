import type { InvoiceData } from './invoice'

/** A made-up invoice so the block has something to show. Pass your own through the `invoice` prop. */
export const sampleInvoice: InvoiceData = {
  number: 'INV-2026-0142',
  issued: '2026-12-01',
  due: '2026-12-31',
  status: 'due',
  currency: 'USD',
  from: {
    name: 'Northwind Studio',
    address: ['48 Harbour Street', 'Portland, OR 97204', 'United States'],
    email: 'billing@northwind.example',
    taxId: 'EIN 12-3456789',
  },
  to: {
    name: 'Fernhill Coffee Co.',
    address: ['Attn: Priya Raman', '9 Mill Lane', 'Seattle, WA 98101'],
    email: 'accounts@fernhill.example',
  },
  lines: [
    { description: 'Website redesign', detail: 'Discovery, design and build, phase 2 of 3', quantity: 1, unitPrice: 6400 },
    { description: 'Content migration', detail: '84 pages at a fixed rate', quantity: 84, unitPrice: 22.5 },
    { description: 'Hosting', detail: 'Dec 1 – Dec 31, 2026', quantity: 1, unitPrice: 49 },
    { description: 'Extra design rounds', quantity: 6, unitPrice: 95 },
  ],
  taxRate: 0.1025,
  taxLabel: 'Sales tax (10.25%)',
  discount: 250,
  paid: 2000,
  notes: 'Thank you for your business. Payment is due within 30 days; please put the invoice number on your transfer.',
  payment: [
    { label: 'Bank', value: 'First Harbour Bank' },
    { label: 'Account name', value: 'Northwind Studio LLC' },
    { label: 'Routing', value: '021000021' },
    { label: 'Account', value: '•••• 4417' },
  ],
}
