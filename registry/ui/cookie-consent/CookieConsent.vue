<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { Button } from '../button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../dialog'
import { Label } from '../label'
import { Switch } from '../switch'
import { useConsent, type ConsentCategory } from './consent'

const props = withDefaults(
  defineProps<{
    /** What cookies are used for. Those marked `required` are always on. */
    categories?: ConsentCategory[]
    /** Where the choice is kept in localStorage. */
    storageKey?: string
    /** Change this to ask everyone again, when what cookies are used for changes. */
    version?: string
    title?: string
    /**
     * "fixed": a strip along the bottom of the window (the default).
     * "inline": sits where it is placed, for a page of its own or a preview.
     */
    position?: 'fixed' | 'inline'
    acceptLabel?: string
    rejectLabel?: string
    customiseLabel?: string
    saveLabel?: string
  }>(),
  {
    categories: () => [
      { id: 'necessary', label: 'Necessary', description: 'Keep you signed in and remember what is in your basket. These cannot be turned off.', required: true },
      { id: 'analytics', label: 'Analytics', description: 'Count visits and see which pages are used, so we can improve them.' },
      { id: 'marketing', label: 'Marketing', description: 'Show you relevant adverts on other websites.' },
    ],
    storageKey: 'ermine-consent',
    version: '1',
    title: 'Cookies',
    position: 'fixed',
    acceptLabel: 'Accept all',
    rejectLabel: 'Reject all',
    customiseLabel: 'Choose',
    saveLabel: 'Save choices',
  },
)

const emit = defineEmits<{
  /** The visitor made a choice: every category, on or off. */
  change: [choices: Record<string, boolean>]
}>()

defineSlots<{
  /** The message in the banner. */
  default?: () => unknown
}>()

const uid = useId()
const consent = useConsent({ storageKey: props.storageKey, version: props.version })

/** The switches in the preferences, starting from the saved choice or everything optional off. */
const draft = ref<Record<string, boolean>>({})
function fill() {
  draft.value = Object.fromEntries(props.categories.map((category) => [category.id, category.required || consent.allowed(category.id)]))
}
watch(consent.preferencesOpen, (open) => open && fill(), { immediate: true })

function decide(choice: 'all' | 'none' | 'draft') {
  const choices = Object.fromEntries(
    props.categories.map((category) => [category.id, category.required || choice === 'all' || (choice === 'draft' && draft.value[category.id] === true)]),
  )
  consent.save(choices)
  consent.preferencesOpen.value = false
  emit('change', choices)
}

const showBanner = computed(() => consent.ready.value && !consent.decided.value)
</script>

<template>
  <section v-if="showBanner" class="er-cookie-consent" :data-position="position" :aria-labelledby="`${uid}-title`">
    <div class="er-cookie-consent-text">
      <p :id="`${uid}-title`" class="er-cookie-consent-title">{{ title }}</p>
      <p class="er-cookie-consent-message">
        <slot>We use cookies to keep the site working and, if you agree, to understand how it is used and to show relevant adverts.</slot>
      </p>
    </div>
    <div class="er-cookie-consent-actions">
      <Button variant="ghost" size="sm" @click="consent.openPreferences()">{{ customiseLabel }}</Button>
      <!-- Refusing is as easy and as prominent as agreeing, as the rules in many places require. -->
      <Button variant="secondary" size="sm" @click="decide('none')">{{ rejectLabel }}</Button>
      <Button variant="secondary" size="sm" @click="decide('all')">{{ acceptLabel }}</Button>
    </div>
  </section>

  <Dialog v-model:open="consent.preferencesOpen.value">
    <DialogContent class="er-cookie-consent-dialog">
      <DialogHeader>
        <DialogTitle>Cookie preferences</DialogTitle>
        <DialogDescription>Choose what we may use cookies for. You can change this at any time.</DialogDescription>
      </DialogHeader>
      <ul class="er-cookie-consent-list">
        <li v-for="category in categories" :key="category.id" class="er-cookie-consent-category">
          <div>
            <Label :for="`${uid}-${category.id}`">{{ category.label }}</Label>
            <p v-if="category.description" :id="`${uid}-${category.id}-about`" class="er-cookie-consent-about">{{ category.description }}</p>
          </div>
          <Switch
            :id="`${uid}-${category.id}`"
            v-model="draft[category.id]"
            :disabled="category.required"
            :aria-describedby="category.description ? `${uid}-${category.id}-about` : undefined"
          />
        </li>
      </ul>
      <DialogFooter>
        <Button variant="outline" @click="decide('draft')">{{ saveLabel }}</Button>
        <Button variant="outline" @click="decide('all')">{{ acceptLabel }}</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<style>
@layer components {
  .er-cookie-consent {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem 1.5rem;
    padding: 1rem 1.25rem;
    border: 1px solid var(--er-border);
    border-radius: var(--er-radius-lg);
    background: var(--er-popover);
    color: var(--er-popover-foreground);
    box-shadow: var(--er-shadow-lg);
  }

  .er-cookie-consent[data-position='fixed'] {
    position: fixed;
    right: 1rem;
    bottom: 1rem;
    left: 1rem;
    z-index: var(--er-z-overlay);
    max-width: 56rem;
    margin-inline: auto;
  }

  .er-cookie-consent-text {
    flex: 1 1 20rem;
    min-width: 0;
  }

  .er-cookie-consent-title {
    margin: 0 0 0.25rem;
    font-size: 0.9375rem;
    font-weight: var(--er-weight-semibold);
  }

  .er-cookie-consent-message {
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
    line-height: 1.5;
  }

  .er-cookie-consent-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  .er-cookie-consent-list {
    display: grid;
    gap: 1rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .er-cookie-consent-category {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 1rem;
  }

  .er-cookie-consent-about {
    margin: 0.25rem 0 0;
    color: var(--er-muted-foreground);
    font-size: 0.8125rem;
    line-height: 1.45;
  }
}
</style>
