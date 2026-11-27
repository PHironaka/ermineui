<script setup lang="ts">
import { nextTick, onMounted, ref, useId, watch } from 'vue'
import { Button } from '../button'
import { Card, CardContent, CardDescription, CardHeader } from '../card'
import { Field } from '../field'
import { PasswordInput } from '../input-group'

const props = withDefaults(
  defineProps<{
    /**
     * Says whether a password is right. Call your server here for anything that must stay private,
     * or use `matchesHash('<sha-256>')` to keep content out of casual view on a static site.
     */
    verify: (password: string) => boolean | Promise<boolean>
    /** How long a right password lasts: this tab ("session"), this browser ("local"), or this page view ("none"). */
    remember?: 'session' | 'local' | 'none'
    /** Where it is remembered. Give each gate its own key to protect pages with different passwords. */
    storageKey?: string
    /** "page" fills the window and centres the form; "inline" fills only its own box. */
    layout?: 'page' | 'inline'
    title?: string
    description?: string
    label?: string
    submitLabel?: string
    /** Shown after a wrong password. */
    errorMessage?: string
    /** Heading level of the title. */
    titleAs?: string
  }>(),
  {
    remember: 'session',
    storageKey: 'ermine-password-gate',
    layout: 'page',
    title: 'Password required',
    description: 'This page is private. Enter the password to see it.',
    label: 'Password',
    submitLabel: 'Unlock',
    errorMessage: 'That password is not right.',
    titleAs: 'h1',
  },
)

/** Whether the content is showing. Set it to false to lock again. */
const unlocked = defineModel<boolean>('unlocked', { default: false })

const emit = defineEmits<{
  /** The right password was entered. */
  unlock: []
  /** A wrong one was, `attempts` times so far. */
  fail: [attempts: number]
}>()

defineSlots<{
  /** What the password protects. It is not rendered, so not in the page, until unlocked. */
  default?: (props: { lock: () => void }) => unknown
  /** Under the form: who to ask for the password, a link back. */
  footer?: () => unknown
}>()

const id = useId()
const password = ref('')
const error = ref('')
const checking = ref(false)
const attempts = ref(0)
const content = ref<HTMLElement | null>(null)
// Storage is read once mounted, so a server render and the first client render agree. Until then
// nothing shows, so a remembered reader never sees the form flash up.
const ready = ref(false)

function storage(): Storage | null {
  if (props.remember === 'none') return null
  try {
    return props.remember === 'local' ? localStorage : sessionStorage
  } catch {
    // Storage can be switched off, or throw in a sandboxed frame.
    return null
  }
}

onMounted(() => {
  if (storage()?.getItem(props.storageKey) === 'unlocked') unlocked.value = true
  ready.value = true
})

watch(unlocked, (isUnlocked) => {
  try {
    if (isUnlocked) storage()?.setItem(props.storageKey, 'unlocked')
    else storage()?.removeItem(props.storageKey)
  } catch {
    // Full or blocked storage only means asking again next time.
  }
})

async function submit() {
  if (checking.value) return
  if (!password.value) {
    error.value = `Enter the ${props.label.toLowerCase()}.`
    return
  }
  checking.value = true
  error.value = ''
  try {
    if (await props.verify(password.value)) {
      password.value = ''
      attempts.value = 0
      unlocked.value = true
      emit('unlock')
      // Focus would otherwise fall to the body when the form goes; start the reader at the content.
      await nextTick()
      content.value?.focus()
    } else {
      attempts.value++
      error.value = props.errorMessage
      emit('fail', attempts.value)
    }
  } catch {
    error.value = 'The password could not be checked. Try again.'
  } finally {
    checking.value = false
  }
}

function lock() {
  unlocked.value = false
}
</script>

<template>
  <div v-if="ready && unlocked" ref="content" class="er-password-gate-content" tabindex="-1">
    <slot :lock="lock" />
  </div>
  <div v-else-if="ready" class="er-password-gate" :data-layout="layout">
    <Card class="er-password-gate-card">
      <CardHeader class="er-password-gate-header">
        <span class="er-password-gate-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="4" y="11" width="16" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
        </span>
        <component :is="titleAs" :id="`${id}-title`" class="er-card-title">{{ title }}</component>
        <CardDescription v-if="description">{{ description }}</CardDescription>
      </CardHeader>
      <CardContent>
        <form class="er-password-gate-form" novalidate :aria-labelledby="`${id}-title`" @submit.prevent="submit">
          <Field v-slot="{ control }" :label="label" :error="error">
            <PasswordInput
              v-bind="control"
              v-model="password"
              name="password"
              autocomplete="current-password"
              :autofocus="layout === 'page'"
              @input="error = ''"
            />
          </Field>
          <Button type="submit" :loading="checking">{{ submitLabel }}</Button>
        </form>
      </CardContent>
    </Card>
    <div v-if="$slots.footer" class="er-password-gate-footer"><slot name="footer" /></div>
  </div>
</template>

<style>
@layer components {
  .er-password-gate {
    display: grid;
    place-content: center;
    justify-items: center;
    gap: var(--er-space-4);
    padding: var(--er-space-6);
  }

  .er-password-gate[data-layout='page'] {
    min-height: 100dvh;
  }

  .er-password-gate[data-layout='inline'] {
    min-height: 100%;
  }

  .er-password-gate-card {
    width: min(100%, 24rem);
  }

  .er-password-gate-header {
    justify-items: center;
    text-align: center;
  }

  .er-password-gate-icon {
    display: grid;
    place-items: center;
    width: var(--er-space-10);
    height: var(--er-space-10);
    margin-bottom: var(--er-space-2);
    border-radius: var(--er-radius-pill);
    background: var(--er-muted);
    color: var(--er-foreground);
  }

  .er-password-gate-icon svg {
    width: 1.25rem;
    height: 1.25rem;
  }

  .er-password-gate-form {
    display: grid;
    gap: var(--er-space-4);
  }

  .er-password-gate-footer {
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
    text-align: center;
  }

  .er-password-gate-content:focus {
    outline: none;
  }
}
</style>
