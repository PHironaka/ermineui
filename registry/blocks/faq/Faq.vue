<script setup lang="ts">
import { useId } from 'vue'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../../ui/accordion'
import { sampleFaqContact, sampleFaqIntro, sampleFaqItems, type FaqContact, type FaqItem } from './sample-data'

const props = withDefaults(
  defineProps<{
    title?: string
    /** A sentence under the title. An empty string leaves it out. */
    description?: string
    items?: FaqItem[]
    /** `stacked`: the heading above the questions. `split`: the heading on the left, the questions on the right. */
    layout?: 'stacked' | 'split'
    /** Let more than one answer be open at a time. */
    multiple?: boolean
    /** A line with a link for anything not covered. `null` leaves it out. */
    contact?: FaqContact | null
    titleAs?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5'
  }>(),
  {
    title: sampleFaqIntro.title,
    description: sampleFaqIntro.description,
    items: () => sampleFaqItems,
    layout: 'stacked',
    contact: () => sampleFaqContact,
    titleAs: 'h2',
  },
)

defineSlots<{
  /** The answer to one question, for links or more than one paragraph. */
  answer?: (props: { item: FaqItem; index: number }) => unknown
}>()

const id = useId()
const questionLevel = (): 'h2' | 'h3' | 'h4' | 'h5' | 'h6' => `h${Math.min(Number(props.titleAs.slice(1)) + 1, 6)}` as 'h3'
</script>

<template>
  <section class="er-faq" :data-layout="layout" :aria-labelledby="`${id}-title`">
    <div class="er-faq-head">
      <component :is="titleAs" :id="`${id}-title`" class="er-faq-title">{{ title }}</component>
      <p v-if="description" class="er-faq-description">{{ description }}</p>
      <p v-if="contact" class="er-faq-contact">
        {{ contact.text }} <a :href="contact.href">{{ contact.label }}</a>
      </p>
    </div>

    <Accordion class="er-faq-list" :type="multiple ? 'multiple' : 'single'" collapsible>
      <AccordionItem v-for="(item, index) in items" :key="item.question" :value="String(index)">
        <AccordionTrigger :heading="questionLevel()">{{ item.question }}</AccordionTrigger>
        <AccordionContent>
          <slot name="answer" :item="item" :index="index">
            <p>{{ item.answer }}</p>
          </slot>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  </section>
</template>

<style>
@layer components {
  .er-faq {
    container-type: inline-size;
    display: grid;
    gap: var(--er-space-8);
  }

  .er-faq-head {
    display: grid;
    align-content: start;
    gap: var(--er-space-3);
    max-width: 36rem;
  }

  .er-faq-title {
    margin: 0;
    color: var(--er-foreground);
    font-family: var(--er-font-display, inherit);
    font-size: clamp(1.625rem, 4cqi, 2.25rem);
    font-weight: var(--er-weight-semibold);
    line-height: 1.15;
    text-wrap: balance;
  }

  .er-faq-description,
  .er-faq-contact {
    margin: 0;
    color: var(--er-muted-foreground);
    line-height: 1.6;
  }

  .er-faq-contact a {
    border-radius: var(--er-radius-sm);
    color: var(--er-foreground);
    font-weight: var(--er-weight-medium);
    text-underline-offset: 0.2em;
  }

  .er-faq-contact a:focus-visible {
    outline: 2px solid var(--er-ring);
    outline-offset: 2px;
  }

  .er-faq-list p {
    margin: 0;
    line-height: 1.6;
  }

  .er-faq-list p + p {
    margin-top: var(--er-space-3);
  }

  @container (min-width: 48rem) {
    .er-faq[data-layout='split'] {
      grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
      gap: var(--er-space-12);
    }
  }
}
</style>
