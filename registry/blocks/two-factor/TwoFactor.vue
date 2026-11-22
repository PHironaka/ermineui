<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { Alert, AlertDescription } from '../../ui/alert'
import { Button } from '../../ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../../ui/card'
import { Checkbox } from '../../ui/checkbox'
import { Field } from '../../ui/field'
import { Input } from '../../ui/input'
import { Label } from '../../ui/label'
import { PinInput } from '../../ui/pin-input'

const props = withDefaults(
  defineProps<{
    /** Where the code comes from. An app makes its own codes, so there is nothing to send again. */
    method?: 'app' | 'sms' | 'email'
    /** Where a text or email went, already shortened: "•••• 0142" or "a•••@northwind.example". */
    destination?: string
    /** How many characters the code has. */
    length?: number
    /** Seconds to wait before another code can be sent. */
    resendAfter?: number
    /** Offer "Trust this device", for this many days. 0 leaves it out. */
    trustDays?: number
    /** Set while the code is being checked. */
    loading?: boolean
    /**
     * What went wrong, such as a code that has expired. Setting it clears the boxes for another try;
     * clear it when `verify` fires, so the same message given twice still counts as new.
     */
    error?: string
    /** A link back to the first sign-in step. */
    backHref?: string
  }>(),
  { method: 'app', destination: '', length: 6, resendAfter: 30, trustDays: 30 },
)

const emit = defineEmits<{
  /** A full code, or a recovery code, to check. */
  verify: [code: string, details: { recovery: boolean; trust: boolean }]
  /** Send a new code by text or email. */
  resend: []
}>()

const root = ref<HTMLElement | null>(null)
const code = ref('')
const recoveryCode = ref('')
const recovery = ref(false)
const trust = ref(false)
const recoveryError = ref('')

const description = computed(() => {
  if (recovery.value) return 'Enter one of the recovery codes you saved when you turned on two-step sign-in. Each one works once.'
  if (props.method === 'sms') return `We texted a ${props.length}-digit code to ${props.destination || 'your phone'}.`
  if (props.method === 'email') return `We emailed a ${props.length}-digit code to ${props.destination || 'your address'}.`
  return `Open your authenticator app and enter the ${props.length}-digit code it shows for this account.`
})

function send(value: string, isRecovery: boolean) {
  emit('verify', value, { recovery: isRecovery, trust: trust.value })
}

function submitRecovery() {
  const value = recoveryCode.value.trim()
  recoveryError.value = value ? '' : 'Enter a recovery code.'
  if (value) send(value, true)
}

// A wrong code empties the boxes and puts the cursor back in the first.
watch(
  () => props.error,
  async (error) => {
    if (!error) return
    code.value = ''
    await nextTick()
    root.value?.querySelector<HTMLInputElement>(recovery.value ? '.er-two-factor-recovery input' : '.er-pin-input input')?.focus()
  },
)

async function switchMode() {
  recovery.value = !recovery.value
  recoveryError.value = ''
  await nextTick()
  root.value?.querySelector<HTMLInputElement>(recovery.value ? '.er-two-factor-recovery input' : '.er-pin-input input')?.focus()
}

// Sending again waits a little, counted down on the button.
const wait = ref(0)
let timer: ReturnType<typeof setInterval> | undefined
const resendNote = ref('')
function resend() {
  if (wait.value > 0) return
  emit('resend')
  resendNote.value = `A new code is on its way to ${props.destination || (props.method === 'sms' ? 'your phone' : 'your address')}.`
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
  <div ref="root" class="er-two-factor">
    <Card>
      <CardHeader>
        <CardTitle>{{ recovery ? 'Use a recovery code' : 'Two-step verification' }}</CardTitle>
        <CardDescription>{{ description }}</CardDescription>
      </CardHeader>

      <CardContent class="er-two-factor-body">
        <Alert v-if="error" variant="destructive">
          <AlertDescription>{{ error }}</AlertDescription>
        </Alert>

        <form v-if="recovery" class="er-two-factor-recovery" novalidate @submit.prevent="submitRecovery">
          <Field v-slot="{ control }" label="Recovery code" :error="recoveryError">
            <Input v-bind="control" :aria-invalid="error || recoveryError ? 'true' : undefined" v-model="recoveryCode" name="recovery-code" autocomplete="off" spellcheck="false" placeholder="xxxx-xxxx" />
          </Field>
          <Button type="submit" :loading="loading">Verify</Button>
        </form>

        <!-- The code is sent as soon as the last box is filled; there is no button to press. -->
        <div v-else class="er-two-factor-code">
          <PinInput v-model="code" :length="length" :disabled="loading" :aria-invalid="error ? 'true' : undefined" @complete="send($event, false)" />
          <p v-if="loading" class="er-two-factor-muted" role="status">Checking…</p>
        </div>

        <Label v-if="trustDays > 0" class="er-two-factor-trust">
          <Checkbox v-model="trust" />
          Trust this device for {{ trustDays }} days
        </Label>
      </CardContent>

      <CardFooter class="er-two-factor-footer">
        <template v-if="!recovery && method !== 'app'">
          <Button variant="link" :disabled="wait > 0" @click="resend">
            {{ wait > 0 ? `Send a new code in ${wait} s` : 'Send a new code' }}
          </Button>
          <p class="er-two-factor-muted" role="status">{{ resendNote }}</p>
        </template>
        <Button variant="link" @click="switchMode">
          {{ recovery ? (method === 'app' ? 'Use your authenticator app instead' : 'Use a code we send you instead') : 'Use a recovery code instead' }}
        </Button>
        <a v-if="backHref" :href="backHref" class="er-two-factor-link">Back to sign in</a>
      </CardFooter>
    </Card>
  </div>
</template>

<style>
@layer components {
  .er-two-factor {
    width: 100%;
    max-width: 26rem;
  }

  .er-two-factor .er-two-factor-body {
    display: grid;
    gap: var(--er-space-5);
  }

  .er-two-factor-code {
    display: grid;
    gap: var(--er-space-2);
  }

  .er-two-factor-recovery {
    display: grid;
    gap: var(--er-space-3);
  }

  .er-two-factor-trust {
    display: flex;
    align-items: center;
    gap: var(--er-space-2);
    font-weight: var(--er-weight-regular, 400);
  }

  .er-two-factor .er-two-factor-footer {
    display: grid;
    justify-items: start;
    gap: var(--er-space-1);
  }

  .er-two-factor-footer .er-button[data-variant='link'] {
    height: auto;
    padding: var(--er-space-1) 0;
  }

  .er-two-factor-muted {
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
  }

  .er-two-factor-muted:empty {
    display: none;
  }

  .er-two-factor-link {
    padding: var(--er-space-1) 0;
    border-radius: var(--er-radius-sm);
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
    text-underline-offset: 3px;
  }

  .er-two-factor-link:focus-visible {
    outline: 2px solid var(--er-ring);
    outline-offset: 2px;
  }
}
</style>
