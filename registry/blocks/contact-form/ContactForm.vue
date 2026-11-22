<script setup lang="ts">
import { nextTick, reactive, ref, useId } from 'vue'
import { Alert, AlertDescription } from '../../ui/alert'
import { Button } from '../../ui/button'
import { Field, email, minLength, required, useValidation } from '../../ui/field'
import { Input } from '../../ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger } from '../../ui/select'
import { Textarea } from '../../ui/textarea'
import { sampleContactDetails, sampleContactTopics, type ContactDetail, type ContactMessage } from './sample-data'

const props = withDefaults(
  defineProps<{
    title?: string
    description?: string
    /** Choices for what the message is about. An empty list leaves the box out. */
    topics?: string[]
    /** Other ways to get in touch, beside the form. An empty list leaves them out. */
    details?: ContactDetail[]
    /** The shortest message allowed. */
    minMessage?: number
    /** Set while the message is being sent. */
    loading?: boolean
    /** What went wrong on the server. */
    error?: string
    /** What to say once sent. */
    successMessage?: string
    titleAs?: string
  }>(),
  {
    title: 'Get in touch',
    description: 'Tell us what you need and the right person will write back, usually within a working day.',
    topics: () => sampleContactTopics,
    details: () => sampleContactDetails,
    minMessage: 10,
    successMessage: 'Thanks. Your message is with us, and we will reply to the address you gave.',
    titleAs: 'h2',
  },
)

const emit = defineEmits<{
  /** The form passed its checks. Send it to your server, then set `sent`. */
  submit: [values: ContactMessage]
}>()

/** Set to true once the message has gone through. */
const sent = defineModel<boolean>('sent', { default: false })

const id = useId()
const values = reactive<ContactMessage>({ name: '', email: '', topic: '', message: '' })
const form = useValidation(values, {
  name: [required('Enter your name.')],
  email: [required('Enter your email address.'), email()],
  topic: [(value) => props.topics.length > 0 && !value && 'Choose what this is about.'],
  message: [required('Write your message.'), minLength(props.minMessage, `Write at least ${props.minMessage} characters.`)],
})
const root = ref<HTMLElement | null>(null)

function submit() {
  if (form.validate()) emit('submit', { ...values })
}

async function another() {
  sent.value = false
  values.message = ''
  await nextTick()
  root.value?.querySelector('textarea')?.focus()
}
</script>

<template>
  <section ref="root" class="er-contact-form" :aria-labelledby="`${id}-title`">
    <div class="er-contact-form-aside">
      <component :is="titleAs" :id="`${id}-title`" class="er-contact-form-title">{{ title }}</component>
      <p v-if="description" class="er-contact-form-description">{{ description }}</p>
      <dl v-if="details.length" class="er-contact-form-details">
        <div v-for="detail in details" :key="detail.label">
          <dt>{{ detail.label }}</dt>
          <dd>
            <a v-if="detail.href" :href="detail.href">{{ detail.value }}</a>
            <template v-else>{{ detail.value }}</template>
          </dd>
        </div>
      </dl>
    </div>

    <div class="er-contact-form-main">
      <!-- Always in the page, so the change to the thanks is announced. -->
      <div role="status" class="er-contact-form-status">
        <template v-if="sent">
          <p>{{ successMessage }}</p>
          <Button variant="outline" @click="another">Send another message</Button>
        </template>
      </div>

      <!-- novalidate: the messages come from the rules, so they look and read the same in every browser. -->
      <form v-if="!sent" class="er-contact-form-fields" novalidate @submit.prevent="submit">
        <Alert v-if="error" variant="destructive">
          <AlertDescription>{{ error }}</AlertDescription>
        </Alert>
        <div class="er-contact-form-pair">
          <Field v-slot="{ control }" label="Name" required :error="form.errors.name">
            <Input v-bind="control" v-model="values.name" name="name" autocomplete="name" />
          </Field>
          <Field v-slot="{ control }" label="Email" required :error="form.errors.email">
            <Input v-bind="control" v-model="values.email" type="email" name="email" autocomplete="email" @blur="form.touch('email')" />
          </Field>
        </div>
        <Field v-if="topics.length" v-slot="{ control }" label="Topic" required :error="form.errors.topic">
          <Select v-model="values.topic" name="topic">
            <SelectTrigger v-bind="control" placeholder="Choose a topic" />
            <SelectContent>
              <SelectItem v-for="topic in topics" :key="topic" :value="topic">{{ topic }}</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field v-slot="{ control }" label="Message" required :error="form.errors.message">
          <Textarea v-bind="control" v-model="values.message" name="message" rows="6" />
        </Field>
        <div>
          <Button type="submit" :loading="loading">{{ loading ? 'Sending…' : 'Send message' }}</Button>
        </div>
      </form>
    </div>
  </section>
</template>

<style>
@layer components {
  .er-contact-form {
    container-type: inline-size;
    display: grid;
    gap: var(--er-space-10);
  }

  .er-contact-form-aside {
    display: grid;
    align-content: start;
    gap: var(--er-space-3);
  }

  .er-contact-form-title {
    margin: 0;
    color: var(--er-foreground);
    font-family: var(--er-font-display, inherit);
    font-size: clamp(1.625rem, 4cqi, 2.25rem);
    font-weight: var(--er-weight-semibold);
    line-height: 1.15;
  }

  .er-contact-form-description {
    margin: 0;
    color: var(--er-muted-foreground);
    line-height: 1.6;
  }

  .er-contact-form-details {
    display: grid;
    gap: var(--er-space-4);
    margin: var(--er-space-4) 0 0;
  }

  .er-contact-form-details dt {
    color: var(--er-muted-foreground);
    font-size: 0.8125rem;
  }

  .er-contact-form-details dd {
    margin: 0.125rem 0 0;
    color: var(--er-foreground);
    font-weight: var(--er-weight-medium);
  }

  .er-contact-form-details a {
    border-radius: var(--er-radius-sm);
    color: inherit;
    text-underline-offset: 0.2em;
  }

  .er-contact-form-details a:focus-visible {
    outline: 2px solid var(--er-ring);
    outline-offset: 2px;
  }

  .er-contact-form-main {
    display: grid;
    align-content: start;
    gap: var(--er-space-4);
  }

  .er-contact-form-status:empty {
    display: none;
  }

  .er-contact-form-status {
    display: grid;
    justify-items: start;
    gap: var(--er-space-4);
    padding: var(--er-space-6);
    border: 1px solid var(--er-border);
    border-radius: var(--er-radius-lg);
    background: var(--er-card);
  }

  .er-contact-form-status p {
    margin: 0;
    line-height: 1.6;
  }

  .er-contact-form-fields {
    display: grid;
    gap: var(--er-space-5);
  }

  .er-contact-form-pair {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
    gap: var(--er-space-5) var(--er-space-4);
  }

  @container (min-width: 48rem) {
    .er-contact-form {
      grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
      gap: calc(var(--er-space-unit) * 14);
    }
  }
}
</style>
