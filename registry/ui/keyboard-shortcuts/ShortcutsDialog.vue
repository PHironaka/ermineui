<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../dialog'
import { Kbd } from '../kbd'
import type { ShortcutGroup } from './types'

const props = withDefaults(
  defineProps<{
    groups: ShortcutGroup[]
    title?: string
    /** The key that opens the dialog from anywhere outside a text field. `false` turns it off. */
    hotkey?: string | false
    /** Show a box to search the shortcuts by what they do. */
    search?: boolean
  }>(),
  { title: 'Keyboard shortcuts', hotkey: '?', search: true },
)

const open = defineModel<boolean>('open', { default: false })

// Worked out after mount: the server cannot know the reader's system.
const apple = ref(false)
onMounted(() => {
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } }
  apple.value = /mac|iphone|ipad|ipod/i.test(nav.userAgentData?.platform ?? nav.platform ?? '')
})

/** How each key is drawn, and what a screen reader says for it. */
function describe(key: string): { shown: string; spoken: string } {
  const mac: Record<string, [string, string]> = { Mod: ['⌘', 'Command'], Meta: ['⌘', 'Command'], Alt: ['⌥', 'Option'], Shift: ['⇧', 'Shift'], Control: ['⌃', 'Control'] }
  const other: Record<string, [string, string]> = { Mod: ['Ctrl', 'Control'], Meta: ['Win', 'Windows'], Alt: ['Alt', 'Alt'], Shift: ['Shift', 'Shift'], Control: ['Ctrl', 'Control'] }
  const common: Record<string, [string, string]> = {
    ArrowUp: ['↑', 'Up arrow'],
    ArrowDown: ['↓', 'Down arrow'],
    ArrowLeft: ['←', 'Left arrow'],
    ArrowRight: ['→', 'Right arrow'],
    Enter: ['Enter', 'Enter'],
    Escape: ['Esc', 'Escape'],
    Backspace: ['⌫', 'Backspace'],
    ' ': ['Space', 'Space'],
    '?': ['?', 'Question mark'],
    '/': ['/', 'Slash'],
  }
  const found = (apple.value ? mac : other)[key] ?? common[key]
  if (found) return { shown: found[0], spoken: found[1] }
  return { shown: key.length === 1 ? key.toUpperCase() : key, spoken: key.length === 1 ? key.toUpperCase() : key }
}

const query = ref('')
const shown = computed(() => {
  const term = query.value.trim().toLowerCase()
  if (!term) return props.groups
  return props.groups
    .map((group) => ({ ...group, shortcuts: group.shortcuts.filter((shortcut) => shortcut.label.toLowerCase().includes(term)) }))
    .filter((group) => group.shortcuts.length)
})

function typing(target: EventTarget | null) {
  const element = target as HTMLElement | null
  return !!element && (element.isContentEditable || /^(input|textarea|select)$/i.test(element.tagName))
}

function onKeydown(event: KeyboardEvent) {
  if (!props.hotkey || open.value || event.defaultPrevented) return
  if (event.key !== props.hotkey || event.ctrlKey || event.metaKey || event.altKey || typing(event.target)) return
  event.preventDefault()
  query.value = ''
  open.value = true
}

onMounted(() => document.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown))
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="er-shortcuts">
      <DialogHeader>
        <DialogTitle>{{ title }}</DialogTitle>
        <DialogDescription v-if="hotkey">Press {{ describe(hotkey).shown }} anywhere outside a text field to open this list.</DialogDescription>
      </DialogHeader>
      <input v-if="search" v-model="query" type="search" class="er-shortcuts-search" aria-label="Search shortcuts" placeholder="Search shortcuts…" />
      <div class="er-shortcuts-groups">
        <section v-for="group in shown" :key="group.title" class="er-shortcuts-group" :aria-label="group.title">
          <h3 class="er-shortcuts-title">{{ group.title }}</h3>
          <dl class="er-shortcuts-list">
            <div v-for="shortcut in group.shortcuts" :key="shortcut.label" class="er-shortcuts-row">
              <dt>{{ shortcut.label }}</dt>
              <dd>
                <template v-for="(key, index) in shortcut.keys" :key="index">
                  <span v-if="index > 0" class="er-shortcuts-plus" aria-hidden="true">+</span>
                  <Kbd>
                    <span aria-hidden="true">{{ describe(key).shown }}</span>
                    <span class="er-shortcuts-sr">{{ describe(key).spoken }}{{ index < shortcut.keys.length - 1 ? ' plus' : '' }}</span>
                  </Kbd>
                </template>
              </dd>
            </div>
          </dl>
        </section>
        <p v-if="!shown.length" class="er-shortcuts-empty" role="status">No shortcut matches “{{ query }}”.</p>
      </div>
    </DialogContent>
  </Dialog>
</template>

<style>
@layer components {
  .er-shortcuts {
    display: grid;
    gap: 1rem;
    max-width: 36rem;
  }

  .er-shortcuts-search {
    width: 100%;
    height: var(--er-control-md);
    padding: 0 0.75rem;
    border: 1px solid var(--er-input);
    border-radius: var(--er-radius-control);
    background: var(--er-input-background);
    color: var(--er-foreground);
    font: inherit;
    font-size: 0.875rem;
  }

  .er-shortcuts-search:focus-visible {
    border-color: var(--er-ring);
    outline: 2px solid color-mix(in oklab, var(--er-ring) 45%, transparent);
  }

  .er-shortcuts-groups {
    display: grid;
    gap: 1.25rem;
    max-height: min(60vh, 28rem);
    overflow-y: auto;
  }

  .er-shortcuts-title {
    margin: 0 0 0.375rem;
    color: var(--er-muted-foreground);
    font-size: 0.75rem;
    font-weight: var(--er-weight-semibold);
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .er-shortcuts-list {
    display: grid;
    margin: 0;
  }

  .er-shortcuts-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.4375rem 0;
    font-size: 0.875rem;
  }

  .er-shortcuts-row + .er-shortcuts-row {
    border-top: 1px solid var(--er-border);
  }

  .er-shortcuts-row dd {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    gap: 0.25rem;
    margin: 0;
  }

  .er-shortcuts-plus {
    color: var(--er-muted-foreground);
    font-size: 0.75rem;
  }

  .er-shortcuts-empty {
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
  }

  .er-shortcuts-sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
}
</style>
