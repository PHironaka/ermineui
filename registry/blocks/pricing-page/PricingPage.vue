<script setup lang="ts">
import { computed, useId } from 'vue'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../../ui/accordion'
import { ComparisonTable, type ComparisonColumn, type ComparisonGroup, type ComparisonRow } from '../../ui/comparison-table'
import { PricingTable, type PricingBilling, type PricingPlan } from '../../ui/pricing-table'
import { samplePricingComparison, samplePricingIntro, samplePricingPlans, samplePricingQuestions, type PricingQuestion } from './sample-data'

const props = withDefaults(
  defineProps<{
    /** A short line above the title. An empty string leaves it out. */
    eyebrow?: string
    title?: string
    description?: string
    plans?: PricingPlan[]
    /** Rows comparing every plan, by plan id. An empty list leaves the table out. */
    comparison?: ReadonlyArray<ComparisonRow | ComparisonGroup>
    /** Questions under the plans. An empty list leaves them out. */
    questions?: PricingQuestion[]
    /** The id of the plan the reader is on now. */
    current?: string
    currency?: string
    locale?: string
    /** Heading level of the page title. Sections and plan names go one and two levels below. */
    titleAs?: 'h1' | 'h2' | 'h3' | 'h4'
  }>(),
  {
    eyebrow: samplePricingIntro.eyebrow,
    title: samplePricingIntro.title,
    description: samplePricingIntro.description,
    plans: () => samplePricingPlans,
    comparison: () => samplePricingComparison,
    questions: () => samplePricingQuestions,
    currency: 'USD',
    locale: 'en-US',
    titleAs: 'h1',
  },
)

const emit = defineEmits<{
  /** A plan's button was pressed, for a plan without an `href`. */
  select: [plan: PricingPlan, billing: PricingBilling]
}>()

/** How the reader wants to pay. Shared by the plans and the comparison's prices. */
const billing = defineModel<PricingBilling>('billing', { default: 'monthly' })

const id = useId()
const level = (step: number) => `h${Math.min(Number(props.titleAs.slice(1)) + step, 6)}` as 'h2' | 'h3' | 'h4' | 'h5' | 'h6'

const money = computed(() => new Intl.NumberFormat(props.locale, { style: 'currency', currency: props.currency, maximumFractionDigits: 0 }))
const columns = computed<ComparisonColumn[]>(() =>
  props.plans.map((plan) => {
    const price = plan.price === undefined ? undefined : typeof plan.price === 'number' ? plan.price : plan.price[billing.value]
    return {
      key: plan.id,
      title: plan.name,
      subtitle: price === undefined ? plan.priceLabel : `${money.value.format(price)} / month`,
      highlight: plan.featured,
    }
  }),
)
</script>

<template>
  <div class="er-pricing-page">
    <header class="er-pricing-page-head">
      <p v-if="eyebrow" class="er-pricing-page-eyebrow">{{ eyebrow }}</p>
      <component :is="titleAs" class="er-pricing-page-title">{{ title }}</component>
      <p v-if="description" class="er-pricing-page-description">{{ description }}</p>
    </header>

    <PricingTable
      v-model:billing="billing"
      :plans="plans"
      :current="current"
      :currency="currency"
      :locale="locale"
      :title-as="level(1)"
      @select="(plan, period) => emit('select', plan, period)"
    />

    <section v-if="comparison.length" class="er-pricing-page-section" :aria-labelledby="`${id}-compare`">
      <component :is="level(1)" :id="`${id}-compare`" class="er-pricing-page-subtitle">Compare every feature</component>
      <ComparisonTable :columns="columns" :rows="comparison" caption="Plans compared" />
    </section>

    <section v-if="questions.length" class="er-pricing-page-section er-pricing-page-questions" :aria-labelledby="`${id}-questions`">
      <component :is="level(1)" :id="`${id}-questions`" class="er-pricing-page-subtitle">Questions about billing</component>
      <Accordion collapsible>
        <AccordionItem v-for="(item, index) in questions" :key="item.question" :value="String(index)">
          <AccordionTrigger :heading="level(2)">{{ item.question }}</AccordionTrigger>
          <AccordionContent><p>{{ item.answer }}</p></AccordionContent>
        </AccordionItem>
      </Accordion>
    </section>
  </div>
</template>

<style>
@layer components {
  .er-pricing-page {
    display: grid;
    gap: calc(var(--er-space-unit) * 14);
  }

  .er-pricing-page-head {
    display: grid;
    justify-items: center;
    gap: var(--er-space-3);
    max-width: 40rem;
    margin-inline: auto;
    text-align: center;
  }

  .er-pricing-page-eyebrow {
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
    font-weight: var(--er-weight-medium);
  }

  .er-pricing-page-title {
    margin: 0;
    color: var(--er-foreground);
    font-family: var(--er-font-display, inherit);
    font-size: clamp(1.875rem, 5vw, 2.75rem);
    font-weight: var(--er-weight-semibold);
    line-height: 1.1;
    text-wrap: balance;
  }

  .er-pricing-page-description {
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 1.0625rem;
    line-height: 1.6;
    text-wrap: pretty;
  }

  .er-pricing-page-section {
    display: grid;
    gap: var(--er-space-5);
    min-width: 0;
  }

  .er-pricing-page-subtitle {
    margin: 0;
    color: var(--er-foreground);
    font-size: 1.375rem;
    font-weight: var(--er-weight-semibold);
  }

  .er-pricing-page-questions {
    width: 100%;
    max-width: 44rem;
    margin-inline: auto;
  }

  .er-pricing-page-questions p {
    margin: 0;
    line-height: 1.6;
  }
}
</style>
