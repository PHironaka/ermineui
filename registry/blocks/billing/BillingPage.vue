<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle } from '../../ui/alert-dialog'
import { Badge } from '../../ui/badge'
import { Button } from '../../ui/button'
import { formatDate } from '../../ui/calendar'
import { Meter } from '../../ui/meter'
import { formatMoney } from '../../ui/price'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../ui/table'
import { sampleInvoices, samplePayment, samplePlan, sampleUsage, type BillingPlan, type BillingUsage, type Invoice, type PaymentMethod } from './sample-data'

const props = withDefaults(
  defineProps<{
    title?: string
    plan?: BillingPlan
    /** Readings against the plan's limits. An empty list leaves the section out. */
    usage?: BillingUsage[]
    /** `null` shows that no card is on file. */
    payment?: PaymentMethod | null
    invoices?: Invoice[]
    currency?: string
    locale?: string
    titleAs?: string
  }>(),
  {
    title: 'Billing',
    plan: () => samplePlan,
    usage: () => sampleUsage,
    payment: () => samplePayment,
    invoices: () => sampleInvoices,
    currency: 'USD',
    locale: 'en-US',
    titleAs: 'h2',
  },
)

const emit = defineEmits<{
  /** "Change plan" was pressed: show your plans, such as the pricing-page block. */
  'change-plan': []
  /** "Update" beside the card was pressed. */
  'update-payment': []
  /** The cancellation was confirmed. The plan runs to its renewal date. */
  cancel: []
  /** A cancelled plan was kept after all. */
  resume: []
}>()

/** Whether the plan has been cancelled and will end on its renewal date. */
const cancelled = defineModel<boolean>('cancelled', { default: false })

const id = useId()
const subheading = computed(() => (/^h[1-5]$/.test(props.titleAs) ? `h${Number(props.titleAs[1]) + 1}` : 'h3'))
const date = (value: string) => formatDate(value, props.locale, { dateStyle: 'medium' })
const money = (amount: number) => formatMoney(amount, props.currency, props.locale)
const number = (value: number) => new Intl.NumberFormat(props.locale, { maximumFractionDigits: 1 }).format(value)
const reading = (item: BillingUsage) => (value: number, max: number) => `${number(value)} of ${number(max)}${item.unit ? ` ${item.unit}` : ''}`

const statusLabel: Record<Invoice['status'], string> = { paid: 'Paid', due: 'Due', failed: 'Failed', refunded: 'Refunded' }
const statusVariant = (status: Invoice['status']) => (status === 'failed' ? 'destructive' : status === 'paid' ? 'secondary' : 'outline')

const confirmOpen = ref(false)
const status = ref('')

function cancel() {
  cancelled.value = true
  emit('cancel')
  status.value = `Your plan is cancelled. It stays active until ${date(props.plan.renews)}.`
}

function resume() {
  cancelled.value = false
  emit('resume')
  status.value = 'Your plan will renew as usual.'
}
</script>

<template>
  <section class="er-billing" :aria-labelledby="`${id}-title`">
    <component :is="titleAs" :id="`${id}-title`" class="er-billing-title">{{ title }}</component>
    <p class="er-billing-status" role="status">{{ status }}</p>

    <div class="er-billing-grid">
      <section class="er-billing-card" :aria-labelledby="`${id}-plan`">
        <component :is="subheading" :id="`${id}-plan`" class="er-billing-heading">Plan</component>
        <div class="er-billing-plan">
          <p class="er-billing-plan-name">
            {{ plan.name }}
            <Badge v-if="cancelled" variant="outline">Cancelled</Badge>
          </p>
          <p class="er-billing-plan-price">
            <strong>{{ money(plan.price) }}</strong> / {{ plan.interval }}
          </p>
        </div>
        <p v-if="plan.summary" class="er-billing-muted">{{ plan.summary }}</p>
        <p class="er-billing-muted">
          <template v-if="cancelled">Ends on {{ date(plan.renews) }}. Nothing more will be charged.</template>
          <template v-else>Renews on {{ date(plan.renews) }}.</template>
        </p>
        <div class="er-billing-actions">
          <Button variant="outline" @click="emit('change-plan')">Change plan</Button>
          <!-- One button that changes, so focus returns to it after the dialog and stays on it. -->
          <Button :variant="cancelled ? 'default' : 'ghost'" @click="cancelled ? resume() : (confirmOpen = true)">{{ cancelled ? 'Keep my plan' : 'Cancel plan' }}</Button>
        </div>
      </section>

      <section class="er-billing-card" :aria-labelledby="`${id}-payment`">
        <component :is="subheading" :id="`${id}-payment`" class="er-billing-heading">Payment method</component>
        <template v-if="payment">
          <div class="er-billing-payment">
            <span class="er-billing-brand" aria-hidden="true">{{ payment.brand }}</span>
            <div>
              <p class="er-billing-strong">{{ payment.brand }} ending in {{ payment.last4 }}</p>
              <p class="er-billing-muted">Expires {{ payment.expires }}</p>
            </div>
          </div>
          <p v-if="payment.email" class="er-billing-muted">Receipts go to {{ payment.email }}.</p>
        </template>
        <p v-else class="er-billing-muted">No card on file. Add one before the plan renews to keep it running.</p>
        <div class="er-billing-actions">
          <Button variant="outline" @click="emit('update-payment')">{{ payment ? 'Update card' : 'Add a card' }}</Button>
        </div>
      </section>
    </div>

    <section v-if="usage.length" class="er-billing-card" :aria-labelledby="`${id}-usage`">
      <component :is="subheading" :id="`${id}-usage`" class="er-billing-heading">Usage this period</component>
      <div class="er-billing-meters">
        <Meter
          v-for="item in usage"
          :key="item.label"
          :label="item.label"
          :value="item.used"
          :max="item.limit"
          :high="item.limit * 0.9"
          optimum="low"
          :format="reading(item)"
        />
      </div>
    </section>

    <section v-if="invoices.length" class="er-billing-invoices" :aria-labelledby="`${id}-invoices`">
      <component :is="subheading" :id="`${id}-invoices`" class="er-billing-heading">Invoices</component>
      <Table :aria-labelledby="`${id}-invoices`">
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Description</TableHead>
            <TableHead class="er-billing-amount">Amount</TableHead>
            <TableHead>Status</TableHead>
            <TableHead><span class="er-billing-sr">Download</span></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="invoice in invoices" :key="invoice.id">
            <TableCell>{{ date(invoice.date) }}</TableCell>
            <TableCell>{{ invoice.description }}</TableCell>
            <TableCell class="er-billing-amount">{{ money(invoice.amount) }}</TableCell>
            <TableCell><Badge :variant="statusVariant(invoice.status)">{{ statusLabel[invoice.status] }}</Badge></TableCell>
            <TableCell>
              <a v-if="invoice.href" class="er-billing-link" :href="invoice.href" :aria-label="`Download invoice ${invoice.id}, ${date(invoice.date)}`">PDF</a>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </section>

    <AlertDialog v-model:open="confirmOpen">
      <AlertDialogContent>
        <AlertDialogTitle>Cancel the {{ plan.name }} plan?</AlertDialogTitle>
        <AlertDialogDescription>
          It stays active until {{ date(plan.renews) }}, and nothing more will be charged. After that, projects over the free limits are paused. You can keep the plan any time before then.
        </AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep plan</AlertDialogCancel>
          <AlertDialogAction variant="destructive" @click="cancel">Cancel plan</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </section>
</template>

<style>
@layer components {
  .er-billing {
    container-type: inline-size;
    display: grid;
    gap: var(--er-space-5);
  }

  .er-billing-title {
    margin: 0;
    color: var(--er-foreground);
    font-family: var(--er-font-display, inherit);
    font-size: 1.375rem;
    font-weight: var(--er-weight-semibold);
  }

  .er-billing-status {
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
  }

  .er-billing-status:empty {
    display: none;
  }

  .er-billing-grid {
    display: grid;
    gap: var(--er-space-5);
  }

  @container (min-width: 40rem) {
    .er-billing-grid {
      grid-template-columns: 3fr 2fr;
    }
  }

  .er-billing-card {
    display: grid;
    align-content: start;
    gap: calc(var(--er-space-unit) * 2.5);
    padding: var(--er-space-5);
    border: 1px solid var(--er-border);
    border-radius: var(--er-radius-lg);
    background: var(--er-card);
    color: var(--er-card-foreground);
  }

  .er-billing-invoices {
    display: grid;
    gap: calc(var(--er-space-unit) * 2.5);
  }

  .er-billing-heading {
    margin: 0;
    font-size: 0.9375rem;
    font-weight: var(--er-weight-semibold);
  }

  .er-billing-plan {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--er-space-2);
  }

  .er-billing-plan-name {
    display: flex;
    align-items: center;
    gap: var(--er-space-2);
    margin: 0;
    font-family: var(--er-font-display, inherit);
    font-size: 1.5rem;
    font-weight: var(--er-weight-semibold);
  }

  .er-billing-plan-price {
    margin: 0;
    color: var(--er-muted-foreground);
  }

  .er-billing-plan-price strong {
    color: var(--er-foreground);
    font-size: 1.125rem;
    font-variant-numeric: tabular-nums;
  }

  .er-billing-muted {
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
  }

  .er-billing-strong {
    margin: 0;
    font-weight: var(--er-weight-medium);
  }

  .er-billing-actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--er-space-2);
    margin-top: calc(var(--er-space-unit) * 1.5);
  }

  .er-billing-payment {
    display: flex;
    align-items: center;
    gap: var(--er-space-3);
  }

  .er-billing-brand {
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 3rem;
    height: 2rem;
    border: 1px solid var(--er-border);
    border-radius: var(--er-radius-sm);
    background: var(--er-muted);
    font-size: 0.6875rem;
    font-weight: var(--er-weight-semibold);
    letter-spacing: 0.02em;
    text-transform: uppercase;
  }

  .er-billing-meters {
    display: grid;
    gap: var(--er-space-4);
  }

  @container (min-width: 40rem) {
    .er-billing-meters {
      grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
      gap: var(--er-space-6);
    }
  }

  .er-billing-amount {
    font-variant-numeric: tabular-nums;
    text-align: right;
  }

  .er-billing-link {
    border-radius: var(--er-radius-sm);
    color: var(--er-foreground);
    font-weight: var(--er-weight-medium);
    text-underline-offset: 3px;
  }

  .er-billing-link:focus-visible {
    outline: 2px solid var(--er-ring);
    outline-offset: 2px;
  }

  .er-billing-sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
}
</style>
