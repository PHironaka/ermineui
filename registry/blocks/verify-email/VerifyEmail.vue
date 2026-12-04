<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { Alert, AlertDescription } from '../../ui/alert'
import { Button } from '../../ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../../ui/card'
import { PinInput } from '../../ui/pin-input'
import { inboxFor, maskEmail } from './mail-apps'

const props = withDefaults(
  defineProps<{
    /** The address the email went to. Shown shortened unless `showFullEmail` is set. */
    email: string
    showFullEmail?: boolean
    /** Also take the code printed in the email, for readers who open mail on another device. 0 leaves the boxes out. */
    codeLength?: number
    /** Seconds to wait before the email can be sent again. */
    resendAfter?: number
    /** Set while a code is being checked. */
    loading?: boolean
    /** What went wrong, such as an expired code. */
    error?: string
    /** Where to go once the address is confirmed. */
    continueHref?: string
  }>(),
  { codeLength: 6, resendAfter: 60 },
)

const emit = defineEmits<{
  /** Send the email again. */
  resend: []
  /** A full code was typed. Check it, then set `verified` or `error`. */
  verify: [code: string]
  /** The reader wants to use a different address. */
  changeEmail: []
}>()

/** Set once the address is confirmed: by the link (polled or pushed from your server) or by the code. */
const verified = defineModel<boolean>('verified', { default: false })

const code = ref('')
const root = ref<HTMLElement | null>(null)

// A wrong code empties the boxes and puts the cursor back in the first.
watch(
  () => props.error,
  async (error) => {
    if (!error) return
    code.value = ''
    await nextTick()
    root.value?.querySelector<HTMLInputElement>('.er-pin-input input')?.focus()
  },
)
const shown = computed(() => (props.showFullEmail ? props.email : maskEmail(props.email)))
const inbox = computed(() => inboxFor(props.email))

const wait = ref(0)
const note = ref('')
let timer: ReturnType<typeof setInterval> | undefined
function resend() {
  if (wait.value > 0) return
  emit('resend')
  note.value = `Sent again to ${shown.value}.`
  wait.value = props.resendAfter
  clearInterval(timer)
  timer = setInterval(() => {
    wait.value -= 1
    if (wait.value <= 0) clearInterval(timer)
  }, 1000)
}
onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <div ref="root" class="er-verify-email">
    <Card>
      <CardHeader>
        <div class="er-verify-email-icon" :data-done="verified || undefined" aria-hidden="true">
          <svg v-if="verified" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
          <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>
        </div>
        <CardTitle>{{ verified ? 'Email confirmed' : 'Check your email' }}</CardTitle>
        <CardDescription v-if="!verified">
          We sent a link to <strong class="er-verify-email-address">{{ shown }}</strong>. Open it to confirm this address is yours.
        </CardDescription>
      </CardHeader>

      <CardContent class="er-verify-email-body" role="status">
        <p v-if="verified" class="er-verify-email-muted">Thanks. {{ shown }} is confirmed, and you’re all set.</p>
      </CardContent>

      <template v-if="!verified">
        <CardContent class="er-verify-email-body">
          <Alert v-if="error" variant="destructive">
            <AlertDescription>{{ error }}</AlertDescription>
          </Alert>
          <Button v-if="inbox" as="a" variant="outline" :href="inbox.href" target="_blank" rel="noopener noreferrer">
            Open {{ inbox.name }}
            <span class="er-verify-email-hidden">(opens in a new tab)</span>
          </Button>
          <div v-if="codeLength > 0" class="er-verify-email-code">
            <p class="er-verify-email-muted">Or type the {{ codeLength }}-digit code from the email:</p>
            <PinInput v-model="code" :length="codeLength" :disabled="loading" label="Code from the email" :aria-invalid="error ? 'true' : undefined" @complete="emit('verify', $event)" />
            <p v-if="loading" class="er-verify-email-muted" role="status">Checking…</p>
          </div>
        </CardContent>
        <CardFooter class="er-verify-email-footer">
          <p class="er-verify-email-muted">Nothing there? Check spam, or</p>
          <Button variant="link" :disabled="wait > 0" @click="resend">{{ wait > 0 ? `send it again in ${wait} s` : 'send it again' }}</Button>
          <p class="er-verify-email-muted" role="status">{{ note }}</p>
          <Button variant="link" @click="emit('changeEmail')">Use a different email</Button>
        </CardFooter>
      </template>
      <CardFooter v-else-if="continueHref">
        <Button as="a" :href="continueHref" class="er-verify-email-continue">Continue</Button>
      </CardFooter>
    </Card>
  </div>
</template>

<style>
@layer components {
  .er-verify-email {
    width: 100%;
    max-width: 26rem;
  }

  .er-verify-email-icon {
    display: grid;
    place-items: center;
    width: var(--er-space-12);
    height: var(--er-space-12);
    margin-bottom: var(--er-space-2);
    border-radius: 50%;
    background: var(--er-muted);
    color: var(--er-foreground);
  }

  .er-verify-email-icon[data-done] {
    background: var(--er-primary);
    color: var(--er-primary-foreground);
  }

  .er-verify-email-icon svg {
    width: var(--er-space-6);
    height: var(--er-space-6);
  }

  .er-verify-email-address {
    color: var(--er-foreground);
    font-weight: var(--er-weight-semibold);
    overflow-wrap: anywhere;
  }

  .er-verify-email .er-verify-email-body {
    display: grid;
    gap: var(--er-space-4);
  }

  .er-verify-email .er-verify-email-body:empty {
    display: none;
  }

  .er-verify-email-code {
    display: grid;
    gap: var(--er-space-2);
  }

  .er-verify-email-muted {
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
  }

  .er-verify-email-muted:empty {
    display: none;
  }

  .er-verify-email .er-verify-email-footer {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 var(--er-space-1);
  }

  .er-verify-email-footer .er-button[data-variant='link'] {
    height: auto;
    padding: var(--er-space-1) 0;
  }

  .er-verify-email-footer .er-verify-email-muted[role='status'] {
    flex-basis: 100%;
  }

  .er-verify-email .er-verify-email-continue {
    width: 100%;
  }

  .er-verify-email-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
}
</style>
