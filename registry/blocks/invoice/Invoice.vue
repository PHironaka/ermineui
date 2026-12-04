<script setup lang="ts">
import { computed, useId } from 'vue'
import { Badge } from '../../ui/badge'
import { Button } from '../../ui/button'
import { formatMoney } from '../../ui/price'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../ui/table'
import { invoiceTotals, lineAmount, type InvoiceData } from './invoice'
import { sampleInvoice } from './sample-data'

const props = withDefaults(
  defineProps<{
    invoice?: InvoiceData
    locale?: string
    /** Show the Print, Download and Pay buttons. They never print. */
    actions?: boolean
    /** Where "Pay now" goes. Without it, the button fires `pay`. */
    payHref?: string
    /** Heading level of the invoice title. */
    titleAs?: 'h1' | 'h2' | 'h3'
  }>(),
  { invoice: () => sampleInvoice, locale: 'en-US', actions: true, titleAs: 'h1' },
)

const emit = defineEmits<{
  /** Make a PDF on your server, or open your own. */
  download: [invoice: InvoiceData]
  pay: [invoice: InvoiceData]
}>()

const id = useId()
const totals = computed(() => invoiceTotals(props.invoice))
const money = (amount: number) => formatMoney(amount, props.invoice.currency, props.locale)
const date = (value: string) => new Intl.DateTimeFormat(props.locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`))
const quantity = (value: number) => new Intl.NumberFormat(props.locale, { maximumFractionDigits: 2 }).format(value)
const status = computed(
  () =>
    ({
      draft: { text: 'Draft', variant: 'outline' },
      due: { text: 'Due', variant: 'secondary' },
      overdue: { text: 'Overdue', variant: 'destructive' },
      paid: { text: 'Paid', variant: 'default' },
      void: { text: 'Void', variant: 'outline' },
    })[props.invoice.status] as { text: string; variant: 'default' | 'secondary' | 'outline' | 'destructive' },
)
const payable = computed(() => totals.value.balance > 0 && (props.invoice.status === 'due' || props.invoice.status === 'overdue'))

function print() {
  window.print()
}
</script>

<template>
  <article class="er-invoice" :aria-labelledby="`${id}-title`" :data-status="invoice.status">
    <div v-if="actions" class="er-invoice-actions">
      <Button variant="outline" @click="print">Print</Button>
      <Button variant="outline" @click="emit('download', invoice)">Download PDF</Button>
      <template v-if="payable">
        <Button v-if="payHref" as="a" :href="payHref">Pay {{ money(totals.balance) }}</Button>
        <Button v-else @click="emit('pay', invoice)">Pay {{ money(totals.balance) }}</Button>
      </template>
    </div>

    <div class="er-invoice-sheet">
      <header class="er-invoice-head">
        <div>
          <p class="er-invoice-brand">{{ invoice.from.name }}</p>
          <component :is="titleAs" :id="`${id}-title`" class="er-invoice-title">
            Invoice <span class="er-invoice-number">{{ invoice.number }}</span>
          </component>
        </div>
        <Badge :variant="status.variant" class="er-invoice-status">{{ status.text }}</Badge>
      </header>

      <dl class="er-invoice-meta">
        <div>
          <dt>Issued</dt>
          <dd><time :datetime="invoice.issued">{{ date(invoice.issued) }}</time></dd>
        </div>
        <div>
          <dt>Due</dt>
          <dd><time :datetime="invoice.due">{{ date(invoice.due) }}</time></dd>
        </div>
        <div>
          <dt>{{ invoice.status === 'paid' ? 'Paid' : 'Amount due' }}</dt>
          <dd class="er-invoice-strong">{{ money(invoice.status === 'paid' ? totals.total : totals.balance) }}</dd>
        </div>
      </dl>

      <div class="er-invoice-parties">
        <section v-for="party in [{ title: 'From', value: invoice.from }, { title: 'Bill to', value: invoice.to }]" :key="party.title" :aria-label="party.title">
          <p class="er-invoice-label">{{ party.title }}</p>
          <address>
            <strong>{{ party.value.name }}</strong>
            <template v-for="line in party.value.address ?? []" :key="line"><br />{{ line }}</template>
            <template v-if="party.value.email"><br /><a :href="`mailto:${party.value.email}`">{{ party.value.email }}</a></template>
            <template v-if="party.value.taxId"><br />{{ party.value.taxId }}</template>
          </address>
        </section>
      </div>

      <Table class="er-invoice-lines" :aria-label="`Items on invoice ${invoice.number}`">
        <TableHeader>
          <TableRow>
            <TableHead>Description</TableHead>
            <TableHead align="right">Qty</TableHead>
            <TableHead align="right">Unit price</TableHead>
            <TableHead align="right">Amount</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="(line, index) in invoice.lines" :key="index">
            <TableCell>
              <span class="er-invoice-item">{{ line.description }}</span>
              <span v-if="line.detail" class="er-invoice-detail">{{ line.detail }}</span>
            </TableCell>
            <TableCell align="right">{{ quantity(line.quantity) }}</TableCell>
            <TableCell align="right">{{ money(line.unitPrice) }}</TableCell>
            <TableCell align="right">{{ money(lineAmount(line)) }}</TableCell>
          </TableRow>
        </TableBody>
      </Table>

      <dl class="er-invoice-totals">
        <div>
          <dt>Subtotal</dt>
          <dd>{{ money(totals.subtotal) }}</dd>
        </div>
        <div v-if="totals.discount">
          <dt>Discount</dt>
          <dd>−{{ money(totals.discount) }}</dd>
        </div>
        <div v-if="invoice.taxRate">
          <dt>{{ invoice.taxLabel ?? 'Tax' }}</dt>
          <dd>{{ money(totals.tax) }}</dd>
        </div>
        <div class="er-invoice-total">
          <dt>Total</dt>
          <dd>{{ money(totals.total) }}</dd>
        </div>
        <div v-if="totals.paid">
          <dt>Paid</dt>
          <dd>−{{ money(totals.paid) }}</dd>
        </div>
        <div v-if="totals.paid || invoice.status !== 'paid'" class="er-invoice-total">
          <dt>Balance due</dt>
          <dd>{{ money(totals.balance) }}</dd>
        </div>
      </dl>

      <footer v-if="invoice.notes || invoice.payment?.length" class="er-invoice-foot">
        <section v-if="invoice.payment?.length" aria-label="How to pay">
          <p class="er-invoice-label">How to pay</p>
          <dl class="er-invoice-payment">
            <div v-for="item in invoice.payment" :key="item.label">
              <dt>{{ item.label }}</dt>
              <dd>{{ item.value }}</dd>
            </div>
          </dl>
        </section>
        <section v-if="invoice.notes" aria-label="Notes">
          <p class="er-invoice-label">Notes</p>
          <p class="er-invoice-notes">{{ invoice.notes }}</p>
        </section>
      </footer>
    </div>
  </article>
</template>

<style>
@layer components {
  .er-invoice {
    display: grid;
    gap: var(--er-space-4);
    width: 100%;
    max-width: var(--er-container-md);
    font-size: 0.875rem;
  }

  .er-invoice-actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: var(--er-space-2);
  }

  .er-invoice-sheet {
    display: grid;
    gap: var(--er-space-8);
    padding: clamp(var(--er-space-5), 4vw, var(--er-space-12));
    border: 1px solid var(--er-border);
    border-radius: var(--er-radius-lg);
    background: var(--er-card);
    color: var(--er-card-foreground);
  }

  .er-invoice-head {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--er-space-4);
  }

  .er-invoice-brand {
    margin: 0 0 var(--er-space-1);
    font-weight: var(--er-weight-semibold);
  }

  .er-invoice-title {
    margin: 0;
    font-family: var(--er-font-display);
    font-size: 1.75rem;
    font-weight: var(--er-weight-heading);
    letter-spacing: var(--er-tracking-heading);
    line-height: 1.15;
  }

  .er-invoice-number {
    color: var(--er-muted-foreground);
    font-weight: var(--er-weight-medium);
    font-variant-numeric: tabular-nums;
  }

  .er-invoice-meta,
  .er-invoice-parties {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(calc(var(--er-space-unit) * 40), 1fr));
    gap: var(--er-space-6);
    margin: 0;
  }

  .er-invoice-meta dt,
  .er-invoice-label {
    margin: 0 0 var(--er-space-1);
    color: var(--er-muted-foreground);
    font-size: 0.75rem;
    font-weight: var(--er-weight-medium);
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .er-invoice-meta dd {
    margin: 0;
    font-variant-numeric: tabular-nums;
  }

  .er-invoice-strong {
    font-weight: var(--er-weight-semibold);
  }

  .er-invoice address {
    font-style: normal;
    line-height: 1.6;
  }

  .er-invoice address a {
    color: inherit;
  }

  .er-invoice-item {
    display: block;
    font-weight: var(--er-weight-medium);
  }

  .er-invoice-detail {
    display: block;
    color: var(--er-muted-foreground);
    font-size: 0.8125rem;
  }

  .er-invoice-lines td {
    font-variant-numeric: tabular-nums;
    vertical-align: top;
  }

  .er-invoice-totals {
    display: grid;
    justify-self: end;
    gap: var(--er-space-2);
    width: min(100%, calc(var(--er-space-unit) * 80));
    margin: 0;
  }

  .er-invoice-totals div,
  .er-invoice-payment div {
    display: flex;
    justify-content: space-between;
    gap: var(--er-space-4);
  }

  .er-invoice-totals dt {
    color: var(--er-muted-foreground);
  }

  .er-invoice-totals dd,
  .er-invoice-payment dd {
    margin: 0;
    font-variant-numeric: tabular-nums;
  }

  .er-invoice-totals .er-invoice-total {
    padding-top: var(--er-space-2);
    border-top: 1px solid var(--er-border);
    font-size: 1rem;
    font-weight: var(--er-weight-semibold);
  }

  .er-invoice-totals .er-invoice-total dt {
    color: inherit;
  }

  .er-invoice-foot {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(calc(var(--er-space-unit) * 56), 1fr));
    gap: var(--er-space-6);
    padding-top: var(--er-space-6);
    border-top: 1px solid var(--er-border);
  }

  .er-invoice-payment {
    display: grid;
    gap: var(--er-space-1);
    margin: 0;
  }

  .er-invoice-payment dt {
    color: var(--er-muted-foreground);
  }

  .er-invoice-notes {
    margin: 0;
    color: var(--er-muted-foreground);
    line-height: 1.6;
  }

  .er-invoice[data-status='void'] .er-invoice-sheet {
    opacity: 0.7;
  }

  /* On paper: no buttons, no frame, and black text on white whatever the theme. */
  @media print {
    .er-invoice {
      max-width: none;
      color-scheme: light;
    }

    .er-invoice-actions {
      display: none;
    }

    .er-invoice-sheet {
      padding: 0;
      border: 0;
      background: none;
    }
  }
}
</style>
