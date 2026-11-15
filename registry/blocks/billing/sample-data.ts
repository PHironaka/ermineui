export interface BillingPlan {
  name: string
  /** Per `interval`, in whole units of the currency. */
  price: number
  interval: 'month' | 'year'
  /** When it next renews (or, once cancelled, ends), as 'YYYY-MM-DD'. */
  renews: string
  /** A line on what the plan includes. */
  summary?: string
}

export interface BillingUsage {
  label: string
  used: number
  limit: number
  /** Written after the numbers, such as "GB". */
  unit?: string
}

export interface PaymentMethod {
  brand: string
  last4: string
  /** As 'MM/YY'. */
  expires: string
  /** Where receipts go. */
  email?: string
}

export interface Invoice {
  id: string
  /** As 'YYYY-MM-DD'. */
  date: string
  description: string
  amount: number
  status: 'paid' | 'due' | 'failed' | 'refunded'
  /** Link to the PDF. */
  href?: string
}

export const samplePlan: BillingPlan = {
  name: 'Team',
  price: 96,
  interval: 'month',
  renews: '2026-12-01',
  summary: '4 seats, 100 GB of storage and 1,000 build hours a month.',
}

export const sampleUsage: BillingUsage[] = [
  { label: 'Seats', used: 4, limit: 4 },
  { label: 'Storage', used: 62.4, limit: 100, unit: 'GB' },
  { label: 'Build hours', used: 318, limit: 1000, unit: 'hours' },
]

export const samplePayment: PaymentMethod = { brand: 'Visa', last4: '4242', expires: '08/28', email: 'accounts@northwind.example' }

export const sampleInvoices: Invoice[] = [
  { id: 'INV-2026-011', date: '2026-11-01', description: 'Team plan, November', amount: 96, status: 'paid', href: '#' },
  { id: 'INV-2026-010', date: '2026-10-01', description: 'Team plan, October', amount: 96, status: 'paid', href: '#' },
  { id: 'INV-2026-009', date: '2026-09-01', description: 'Team plan, September', amount: 96, status: 'refunded', href: '#' },
  { id: 'INV-2026-008', date: '2026-08-01', description: 'Starter plan, August', amount: 24, status: 'paid', href: '#' },
]
