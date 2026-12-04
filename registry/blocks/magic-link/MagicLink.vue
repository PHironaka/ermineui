<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { Alert, AlertDescription } from '../../ui/alert'
import { Button } from '../../ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../../ui/card'
import { Field, email, required, useValidation } from '../../ui/field'
import { Input } from '../../ui/input'
import { PinInput } from '../../ui/pin-input'
import { inboxFor } from './mail-apps'

const props = withDefaults(
  defineProps<{
    title?: string
    description?: string
    /** Set while the request (or the code check) is running. */
    loading?: boolean
    /** What went wrong, such as too many attempts or an expired code. */
    error?: string
    /** How long the link works, in minutes, said in the confirmation. 0 leaves it out. */
    expiresIn?: number
    /** Also take a code from the email, for readers who open mail on another device. 0 leaves the boxes out. */
    codeLength?: number
    /** Seconds to wait before another link can be sent. */
    resendAfter?: number
    /** A link to sign in with a password instead. */
    passwordHref?: string
    /** A link to create an account. */
    signUpHref?: string
  }>(),
  { title: 'Sign in', description: 'We’ll email you a link that signs you in. No password needed.', expiresIn: 15, codeLength: 6, resendAfter: 30 },
)

const emit = defineEmits<{
  /** The address passed its checks: send a link to it, then set `sent`. Also fires when "send again" is pressed. */
  submit: [values: { email: string }]
  /** A full code was typed. */
  verify: [code: string, values: { email: string }]
}>()

/**
 * Set once the request has gone through, whether or not the address has an account: saying "no
 * account" would tell a stranger who is a customer. Sign them up, or send a "no account" email, on your side.
 */
const sent = defineModel<boolean>('sent', { default: false })

const values = reactive({ email: '' })
const form = useValidation(values, { email: [required('Enter your email address.'), email()] })
const root = ref<HTMLElement | null>(null)
const code = ref('')
const inbox = computed(() => inboxFor(values.email))

function submit() {
  if (form.validate()) emit('submit', { ...values })
}

const wait = ref(0)
const note = ref('')
let timer: ReturnType<typeof setInterval> | undefined
function countdown() {
  wait.value = props.resendAfter
  clearInterval(timer)
  timer = setInterval(() => {
    wait.value -= 1
    if (wait.value <= 0) clearInterval(timer)
  }, 1000)
}
function resend() {
  if (wait.value > 0) return
  emit('submit', { ...values })
  note.value = 'A new link is on its way. Only the newest one works.'
  countdown()
}
onBeforeUnmount(() => clearInterval(timer))

// The first link starts the wait too, so "send again" is not pressed while the first email is still arriving.
watch(sent, (isSent, wasSent) => {
  if (isSent && !wasSent) countdown()
})

async function useDifferent() {
  sent.value = false
  note.value = ''
  code.value = ''
  clearInterval(timer)
  wait.value = 0
  await nextTick()
  root.value?.querySelector('input')?.focus()
}

defineExpose({ reset: useDifferent })
</script>

<template>
  <div ref="root" class="er-magic-link">
    <Card>
      <CardHeader>
        <CardTitle>{{ sent ? 'Check your email' : title }}</CardTitle>
        <CardDescription v-if="!sent && description">{{ description }}</CardDescription>
      </CardHeader>

      <!-- Always in the page, so the change from the form to the confirmation is announced. -->
      <CardContent class="er-magic-link-sent" role="status">
        <p v-if="sent">
          We sent a sign-in link to <strong>{{ values.email }}</strong>.<template v-if="expiresIn"> It works for {{ expiresIn }} minutes, once.</template>
        </p>
      </CardContent>

      <template v-if="sent">
        <CardContent class="er-magic-link-fields">
          <Alert v-if="error" variant="destructive">
            <AlertDescription>{{ error }}</AlertDescription>
          </Alert>
          <Button v-if="inbox" as="a" variant="outline" :href="inbox.href" target="_blank" rel="noopener noreferrer">
            Open {{ inbox.name }}
            <span class="er-magic-link-hidden">(opens in a new tab)</span>
          </Button>
          <div v-if="codeLength > 0" class="er-magic-link-code">
            <p class="er-magic-link-muted">Reading this on another device? Type the code from the email:</p>
            <PinInput
              v-model="code"
              :length="codeLength"
              :disabled="loading"
              label="Sign-in code"
              :aria-invalid="error ? 'true' : undefined"
              @complete="emit('verify', $event, { ...values })"
            />
          </div>
        </CardContent>
        <CardFooter class="er-magic-link-footer">
          <Button variant="link" :disabled="wait > 0" @click="resend">{{ wait > 0 ? `Send a new link in ${wait} s` : 'Send a new link' }}</Button>
          <p class="er-magic-link-muted" role="status">{{ note }}</p>
          <Button variant="link" @click="useDifferent">Use a different email</Button>
        </CardFooter>
      </template>

      <!-- novalidate: the messages come from the rules above, so they look and read the same in every browser. -->
      <form v-else novalidate @submit.prevent="submit">
        <CardContent class="er-magic-link-fields">
          <Alert v-if="error" variant="destructive">
            <AlertDescription>{{ error }}</AlertDescription>
          </Alert>
          <Field v-slot="{ control }" label="Email" required :error="form.errors.email">
            <Input v-bind="control" v-model="values.email" type="email" name="email" autocomplete="email webauthn" />
          </Field>
          <Button type="submit" :loading="loading">{{ loading ? 'Sending…' : 'Email me a sign-in link' }}</Button>
        </CardContent>
        <CardFooter v-if="passwordHref || signUpHref" class="er-magic-link-footer">
          <a v-if="passwordHref" :href="passwordHref" class="er-magic-link-link">Sign in with a password instead</a>
          <p v-if="signUpHref" class="er-magic-link-muted">New here? <a :href="signUpHref" class="er-magic-link-link">Create an account</a></p>
        </CardFooter>
      </form>
    </Card>
  </div>
</template>

<style>
@layer components {
  .er-magic-link {
    width: 100%;
    max-width: 24rem;
  }

  .er-magic-link form {
    display: grid;
    gap: var(--er-space-6);
  }

  .er-magic-link .er-magic-link-fields {
    display: grid;
    gap: var(--er-space-4);
  }

  .er-magic-link .er-magic-link-sent {
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
    line-height: 1.5;
  }

  .er-magic-link .er-magic-link-sent:empty {
    display: none;
  }

  .er-magic-link-sent p {
    margin: 0;
  }

  .er-magic-link-sent strong {
    color: var(--er-foreground);
    font-weight: var(--er-weight-semibold);
    overflow-wrap: anywhere;
  }

  .er-magic-link-code {
    display: grid;
    gap: var(--er-space-2);
  }

  .er-magic-link-muted {
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
  }

  .er-magic-link-muted:empty {
    display: none;
  }

  .er-magic-link .er-magic-link-footer {
    display: grid;
    justify-items: start;
    gap: var(--er-space-1);
  }

  .er-magic-link-footer .er-button[data-variant='link'] {
    height: auto;
    padding: var(--er-space-1) 0;
  }

  .er-magic-link-link {
    border-radius: var(--er-radius-sm);
    color: var(--er-foreground);
    font-size: 0.875rem;
    font-weight: var(--er-weight-medium);
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }

  .er-magic-link-link:focus-visible {
    outline: 2px solid var(--er-ring);
    outline-offset: 2px;
  }

  .er-magic-link-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
}
</style>
