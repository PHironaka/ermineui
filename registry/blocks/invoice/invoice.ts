export interface InvoiceParty {
  name: string
  /** The postal address, one line each. */
  address?: string[]
  email?: string
  /** VAT, GST or other tax number. */
  taxId?: string
}

export interface InvoiceLine {
  description: string
  /** A second line under the description, such as the period it covers. */
  detail?: string
  quantity: number
  /** Price of one, in whole units of the currency: 24.5 for $24.50. */
  unitPrice: number
}

export interface InvoiceData {
  number: string
  /** Dates as 'YYYY-MM-DD'. */
  issued: string
  due: string
  status: 'draft' | 'due' | 'overdue' | 'paid' | 'void'
  from: InvoiceParty
  to: InvoiceParty
  lines: InvoiceLine[]
  /** Three-letter currency code. */
  currency: string
  /** Tax as a fraction of the amount after any discount: 0.2 for 20%. */
  taxRate?: number
  /** What to call the tax: VAT, GST, Sales tax. */
  taxLabel?: string
  /** Taken off before tax, in whole units of the currency. */
  discount?: number
  /** Already paid, in whole units of the currency. */
  paid?: number
  /** A line or two for the customer, such as thanks or terms. */
  notes?: string
  /** How to pay: bank details and the like, as label and value pairs. */
  payment?: { label: string; value: string }[]
}

export interface InvoiceTotals {
  subtotal: number
  discount: number
  tax: number
  total: number
  paid: number
  balance: number
}

/** Rounds to cents, the way invoices are written, without 0.1 + 0.2 trouble. */
const cents = (amount: number) => Math.round((amount + Number.EPSILON) * 100) / 100

/** The sums at the bottom of an invoice. Each line is rounded to cents before adding, as it is printed. */
export function invoiceTotals(invoice: Pick<InvoiceData, 'lines' | 'taxRate' | 'discount' | 'paid'>): InvoiceTotals {
  const subtotal = cents(invoice.lines.reduce((sum, line) => sum + lineAmount(line), 0))
  const discount = cents(Math.min(subtotal, Math.max(0, invoice.discount ?? 0)))
  const tax = cents((subtotal - discount) * (invoice.taxRate ?? 0))
  const total = cents(subtotal - discount + tax)
  const paid = cents(Math.max(0, invoice.paid ?? 0))
  return { subtotal, discount, tax, total, paid, balance: cents(Math.max(0, total - paid)) }
}

export const lineAmount = (line: InvoiceLine) => cents(line.quantity * line.unitPrice)
