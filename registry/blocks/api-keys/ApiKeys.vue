<script setup lang="ts">
import { computed, nextTick, reactive, ref, useId, watch } from 'vue'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle } from '../../ui/alert-dialog'
import { Badge } from '../../ui/badge'
import { Button } from '../../ui/button'
import { formatDate } from '../../ui/calendar'
import { CopyButton } from '../../ui/copy-button'
import { Field, maxLength, required, useValidation } from '../../ui/field'
import { Input } from '../../ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger } from '../../ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../ui/table'
import { sampleExpiries, sampleKeys, sampleScopes, type ApiKey, type ApiKeyOption, type ApiKeyRequest, type NewApiKey } from './sample-data'

const props = withDefaults(
  defineProps<{
    title?: string
    description?: string
    /** Access levels a key can have. */
    scopes?: ApiKeyOption[]
    /** Expiry choices, in days; 0 means never. */
    expiries?: { days: number; label: string }[]
    /** Set while a key is being created. */
    loading?: boolean
    locale?: string
    titleAs?: string
  }>(),
  {
    title: 'API keys',
    description: 'Keys let scripts and other services use the API on behalf of this team. Treat them like passwords.',
    scopes: () => sampleScopes,
    expiries: () => sampleExpiries,
    locale: 'en-US',
    titleAs: 'h2',
  },
)

const emit = defineEmits<{
  /** The form passed its checks. Create the key, add it to `keys`, and set `created` to show its secret once. */
  create: [request: ApiKeyRequest]
  /** Revoking was confirmed; the key has been taken off the list. */
  revoke: [key: ApiKey]
}>()

const keys = defineModel<ApiKey[]>('keys', { default: () => sampleKeys })
/** A key just made, whose secret is shown until "Done" is pressed. Set it after `create`; it is cleared here. */
const created = defineModel<NewApiKey | null>('created', { default: null })

const id = useId()
const subheading = computed(() => (/^h[1-5]$/.test(props.titleAs) ? `h${Number(props.titleAs[1]) + 1}` : 'h3'))
const date = (value: string | undefined, empty: string) => (value ? formatDate(value, props.locale, { dateStyle: 'medium' }) : empty)
const scopeLabel = (value: string) => props.scopes.find((scope) => scope.value === value)?.label ?? value

const root = ref<HTMLElement | null>(null)
const status = ref('')

// Create
const draft = reactive({ name: '', scope: props.scopes[0]?.value ?? '', expires: String(props.expiries[1]?.days ?? 0) })
const form = useValidation(draft, {
  name: [required('Give the key a name, so you know later what uses it.'), maxLength(60, 'Keep the name under 60 characters.')],
})

function submit() {
  if (!form.validate()) return
  emit('create', { name: draft.name.trim(), scope: draft.scope, expiresIn: Number(draft.expires) })
}

// The secret appears once: focus moves to it, so it is read out and can be copied straight away.
watch(created, async (key, before) => {
  if (key && !before) {
    draft.name = ''
    form.reset()
    await nextTick()
    root.value?.querySelector<HTMLElement>('.er-api-keys-secret-title')?.focus()
  }
})

async function done() {
  created.value = null
  await nextTick()
  root.value?.querySelector<HTMLInputElement>('.er-api-keys-form input')?.focus()
}

// Revoke, after asking.
const revoking = ref<ApiKey>()
const confirmOpen = ref(false)
function askToRevoke(key: ApiKey) {
  revoking.value = key
  confirmOpen.value = true
}
function revoke() {
  const key = revoking.value
  if (!key) return
  keys.value = keys.value.filter((other) => other.id !== key.id)
  emit('revoke', key)
  status.value = `${key.name} was revoked.`
  // Its row is gone, so focus goes to the form rather than to nothing.
  nextTick(() => root.value?.querySelector<HTMLInputElement>('.er-api-keys-form input')?.focus())
}
</script>

<template>
  <section ref="root" class="er-api-keys" :aria-labelledby="`${id}-title`">
    <header class="er-api-keys-header">
      <component :is="titleAs" :id="`${id}-title`" class="er-api-keys-title">{{ title }}</component>
      <p v-if="description" class="er-api-keys-description">{{ description }}</p>
    </header>

    <div v-if="created" class="er-api-keys-secret" role="region" :aria-labelledby="`${id}-secret`">
      <component :is="subheading" :id="`${id}-secret`" class="er-api-keys-secret-title" tabindex="-1">Copy your new key now</component>
      <p class="er-api-keys-muted">This is the only time {{ created.name }} is shown in full. Store it somewhere safe, such as your password manager or your host's secret settings.</p>
      <div class="er-api-keys-secret-row">
        <Input :model-value="created.secret" readonly :aria-label="`Secret for ${created.name}`" class="er-api-keys-secret-value" @focus="($event.target as HTMLInputElement).select()" />
        <CopyButton :value="created.secret" label="Copy key" variant="outline" size="md">Copy</CopyButton>
      </div>
      <div>
        <Button @click="done">Done</Button>
      </div>
    </div>

    <form v-else class="er-api-keys-form" novalidate @submit.prevent="submit">
      <Field v-slot="{ control }" label="Key name" :error="form.errors.name" class="er-api-keys-name">
        <Input v-bind="control" v-model="draft.name" name="name" autocomplete="off" placeholder="e.g. Production deploys" />
      </Field>
      <Field v-slot="{ control }" label="Access">
        <Select v-model="draft.scope" name="scope">
          <SelectTrigger v-bind="control" />
          <SelectContent>
            <SelectItem v-for="scope in scopes" :key="scope.value" :value="scope.value">{{ scope.label }}</SelectItem>
          </SelectContent>
        </Select>
      </Field>
      <Field v-slot="{ control }" label="Expires after">
        <Select v-model="draft.expires" name="expires">
          <SelectTrigger v-bind="control" />
          <SelectContent>
            <SelectItem v-for="option in expiries" :key="option.days" :value="String(option.days)">{{ option.label }}</SelectItem>
          </SelectContent>
        </Select>
      </Field>
      <Button type="submit" class="er-api-keys-create" :loading="loading">Create key</Button>
    </form>

    <p class="er-api-keys-status" role="status">{{ status }}</p>

    <div class="er-api-keys-list">
      <component :is="subheading" :id="`${id}-keys`" class="er-api-keys-heading">Your keys</component>
      <Table v-if="keys.length" :aria-labelledby="`${id}-keys`">
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Key</TableHead>
            <TableHead>Access</TableHead>
            <TableHead>Created</TableHead>
            <TableHead>Last used</TableHead>
            <TableHead>Expires</TableHead>
            <TableHead><span class="er-api-keys-sr">Actions</span></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="key in keys" :key="key.id">
            <TableCell class="er-api-keys-strong">{{ key.name }}</TableCell>
            <TableCell><code class="er-api-keys-hint">{{ key.hint }}</code></TableCell>
            <TableCell><Badge :variant="key.scope === 'admin' ? 'default' : 'secondary'">{{ scopeLabel(key.scope) }}</Badge></TableCell>
            <TableCell>{{ date(key.created, '') }}</TableCell>
            <TableCell>{{ date(key.lastUsed, 'Never') }}</TableCell>
            <TableCell>{{ date(key.expires, 'Never') }}</TableCell>
            <TableCell>
              <Button variant="ghost" size="sm" :aria-label="`Revoke ${key.name}`" @click="askToRevoke(key)">Revoke</Button>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
      <p v-else class="er-api-keys-muted">No keys yet. Create one above when a script or service needs to use the API.</p>
    </div>

    <AlertDialog v-model:open="confirmOpen">
      <AlertDialogContent>
        <AlertDialogTitle>Revoke {{ revoking?.name }}?</AlertDialogTitle>
        <AlertDialogDescription>Anything using this key stops working straight away. This cannot be undone; you would need to create a new key.</AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogCancel />
          <AlertDialogAction variant="destructive" @click="revoke">Revoke key</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </section>
</template>

<style>
@layer components {
  .er-api-keys {
    container-type: inline-size;
    display: grid;
    gap: var(--er-space-5);
  }

  .er-api-keys-header {
    display: grid;
    gap: calc(var(--er-space-unit) * 1.5);
  }

  .er-api-keys-title {
    margin: 0;
    color: var(--er-foreground);
    font-family: var(--er-font-display, inherit);
    font-size: 1.375rem;
    font-weight: var(--er-weight-semibold);
  }

  .er-api-keys-description,
  .er-api-keys-muted {
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
  }

  .er-api-keys-form,
  .er-api-keys-secret {
    display: grid;
    gap: var(--er-space-3);
    padding: var(--er-space-4);
    border: 1px solid var(--er-border);
    border-radius: var(--er-radius-lg);
    background: var(--er-card);
  }

  @container (min-width: 40rem) {
    .er-api-keys-form {
      grid-template-columns: minmax(0, 1fr) 10rem 8rem auto;
      align-items: start;
    }

    /* Lines the button up with the controls, below their labels. */
    .er-api-keys-create {
      margin-top: calc(var(--er-space-unit) * 6.5);
    }
  }

  .er-api-keys-secret {
    border-color: color-mix(in oklab, var(--er-primary) 45%, var(--er-border));
  }

  .er-api-keys-secret-title,
  .er-api-keys-heading {
    margin: 0;
    font-size: 0.9375rem;
    font-weight: var(--er-weight-semibold);
  }

  .er-api-keys-secret-title:focus-visible {
    outline: 2px solid var(--er-ring);
    outline-offset: 2px;
    border-radius: var(--er-radius-sm);
  }

  .er-api-keys-secret-row {
    display: flex;
    gap: var(--er-space-2);
  }

  .er-api-keys-secret-value {
    flex: 1;
    min-width: 0;
    font-family: var(--er-font-mono, ui-monospace, monospace);
  }

  .er-api-keys-status {
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
  }

  .er-api-keys-status:empty {
    display: none;
  }

  .er-api-keys-list {
    display: grid;
    gap: calc(var(--er-space-unit) * 2.5);
  }

  .er-api-keys-strong {
    font-weight: var(--er-weight-medium);
  }

  .er-api-keys-hint {
    font-family: var(--er-font-mono, ui-monospace, monospace);
    font-size: 0.8125rem;
    white-space: nowrap;
  }

  .er-api-keys-sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
}
</style>
