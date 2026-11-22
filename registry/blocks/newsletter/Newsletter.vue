<script setup lang="ts">
import { nextTick, reactive, ref, useId } from 'vue'
import { Button } from '../../ui/button'
import { Field, email, required, useValidation } from '../../ui/field'
import { Input } from '../../ui/input'

withDefaults(
  defineProps<{
    title?: string
    /** What people will get, and how often. An empty string leaves it out. */
    description?: string
    /** The words on the button. */
    action?: string
    /** A small line under the form, e.g. how to unsubscribe. An empty string leaves it out. */
    note?: string
    /** What to say once signed up. */
    successTitle?: string
    successMessage?: string
    /** `inline`: a band with the text beside the form on a wide screen. `card`: everything stacked in a bordered box. */
    layout?: 'inline' | 'card'
    /** Set while the request is running. */
    loading?: boolean
    /** What went wrong on the server, e.g. "That address could not be added. Try again later." */
    error?: string
    titleAs?: string
  }>(),
  {
    title: 'Get the monthly letter',
    description: 'One email a month: what shipped, what we learned, and nothing else.',
    action: 'Subscribe',
    note: 'Unsubscribe with one click, from any email.',
    successTitle: 'Nearly there',
    successMessage: 'We have sent a link to confirm your address. Press it and you are on the list.',
    layout: 'inline',
    titleAs: 'h2',
  },
)

const emit = defineEmits<{
  /** The address passed its checks. Send it to your server, then set `subscribed`. */
  submit: [values: { email: string }]
}>()

/** Set to true once the address has been taken. */
const subscribed = defineModel<boolean>('subscribed', { default: false })

const id = useId()
const values = reactive({ email: '' })
const form = useValidation(values, { email: [required('Enter your email address.'), email()] })
const root = ref<HTMLElement | null>(null)

function submit() {
  if (form.validate()) emit('submit', { ...values })
}

async function again() {
  subscribed.value = false
  await nextTick()
  root.value?.querySelector('input')?.focus()
}
</script>

<template>
  <section ref="root" class="er-newsletter" :data-layout="layout" :aria-labelledby="`${id}-title`">
    <div class="er-newsletter-copy">
      <component :is="titleAs" :id="`${id}-title`" class="er-newsletter-title">{{ subscribed ? successTitle : title }}</component>
      <p v-if="!subscribed && description" class="er-newsletter-description">{{ description }}</p>
    </div>

    <div class="er-newsletter-side">
      <!-- Always in the page, so the change to the confirmation is announced. -->
      <div role="status" class="er-newsletter-status">
        <template v-if="subscribed">
          <p>{{ successMessage }}</p>
          <button type="button" class="er-newsletter-again" @click="again">Use a different address</button>
        </template>
      </div>

      <!-- novalidate: the messages come from the rules, so they look and read the same in every browser. -->
      <form v-if="!subscribed" class="er-newsletter-form" novalidate @submit.prevent="submit">
        <Field v-slot="{ control }" label="Email" :error="form.errors.email || error" class="er-newsletter-field">
          <div class="er-newsletter-row">
            <Input v-bind="control" v-model="values.email" type="email" name="email" autocomplete="email" placeholder="you@example.com" />
            <Button type="submit" :loading="loading">{{ action }}</Button>
          </div>
        </Field>
        <p v-if="note" class="er-newsletter-note">{{ note }}</p>
      </form>
    </div>
  </section>
</template>

<style>
@layer components {
  .er-newsletter {
    container-type: inline-size;
    display: grid;
    gap: var(--er-space-6);
  }

  .er-newsletter[data-layout='card'] {
    max-width: 30rem;
    padding: calc(var(--er-space-unit) * 7);
    border: 1px solid var(--er-border);
    border-radius: var(--er-radius-lg);
    background: var(--er-card);
  }

  .er-newsletter-copy {
    display: grid;
    align-content: start;
    gap: var(--er-space-2);
  }

  .er-newsletter-title {
    margin: 0;
    color: var(--er-foreground);
    font-family: var(--er-font-display, inherit);
    font-size: 1.5rem;
    font-weight: var(--er-weight-semibold);
    line-height: 1.2;
  }

  .er-newsletter-description,
  .er-newsletter-status p {
    margin: 0;
    color: var(--er-muted-foreground);
    line-height: 1.6;
  }

  .er-newsletter-side {
    display: grid;
    gap: var(--er-space-3);
  }

  .er-newsletter-status:empty {
    display: none;
  }

  .er-newsletter-status {
    display: grid;
    justify-items: start;
    gap: var(--er-space-3);
  }

  .er-newsletter-again {
    padding: 0;
    border: 0;
    border-radius: var(--er-radius-sm);
    background: none;
    color: var(--er-foreground);
    font: inherit;
    font-size: 0.875rem;
    font-weight: var(--er-weight-medium);
    text-decoration: underline;
    text-underline-offset: 0.2em;
    cursor: pointer;
  }

  .er-newsletter-again:focus-visible {
    outline: 2px solid var(--er-ring);
    outline-offset: 2px;
  }

  .er-newsletter-row {
    display: flex;
    flex-wrap: wrap;
    gap: var(--er-space-2);
  }

  .er-newsletter-row > .er-input {
    flex: 1 1 14rem;
    min-width: 0;
  }

  .er-newsletter-note {
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 0.8125rem;
  }

  @container (min-width: 44rem) {
    .er-newsletter[data-layout='inline'] {
      grid-template-columns: 1fr minmax(20rem, 1fr);
      align-items: start;
      gap: var(--er-space-12);
    }
  }
}
</style>
