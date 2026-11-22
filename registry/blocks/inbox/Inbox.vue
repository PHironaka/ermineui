<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { EmptyState } from '../../ui/empty-state'
import { Input } from '../../ui/input'
import { ResizableHandle, ResizablePanel, ResizablePanels } from '../../ui/resizable'
import InboxList from './InboxList.vue'
import InboxReader from './InboxReader.vue'
import { sampleMail, type MailMessage } from './sample-data'

const props = withDefaults(
  defineProps<{
    title?: string
    /** Heading level of the title; the open message's subject is one level below. */
    titleAs?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5'
    /** Below this width, in px, the list and the message take turns instead of sitting side by side. */
    narrowBelow?: number
  }>(),
  { title: 'Inbox', titleAs: 'h2', narrowBelow: 640 },
)

const emit = defineEmits<{
  /** A message was opened. It is marked read here; mark it read on your server too. */
  open: [message: MailMessage]
  reply: [message: MailMessage]
  /** The message was taken out of the list. */
  archive: [message: MailMessage]
  delete: [message: MailMessage]
}>()

/** The messages. Opening one clears its `unread`; archive and delete take it out. */
const messages = defineModel<MailMessage[]>('messages', { default: () => sampleMail.map((message) => ({ ...message })) })
/** The id of the open message. */
const selected = defineModel<string | null>('selected', { default: null })

const query = ref('')
const status = ref('')
const root = ref<HTMLElement | null>(null)
const reader = ref<InstanceType<typeof InboxReader> | null>(null)

const shown = computed(() => {
  const words = query.value.trim().toLowerCase()
  if (!words) return messages.value
  return messages.value.filter((message) => `${message.from} ${message.subject} ${message.body}`.toLowerCase().includes(words))
})
const current = computed(() => messages.value.find((message) => message.id === selected.value))
const unread = computed(() => messages.value.filter((message) => message.unread).length)
const subjectLevel = computed(() => `h${Math.min(Number(props.titleAs.slice(1)) + 1, 6)}`)

// Narrow or wide is decided by the block's own width, so it also works inside a sidebar layout.
// It starts wide, which is what a server renders.
const narrow = ref(false)
let observer: ResizeObserver | undefined
onMounted(() => {
  observer = new ResizeObserver(([entry]) => (narrow.value = (entry?.contentRect.width ?? Infinity) < props.narrowBelow))
  if (root.value) observer.observe(root.value)
})
onBeforeUnmount(() => observer?.disconnect())

async function open(messageId: string) {
  const message = messages.value.find((item) => item.id === messageId)
  if (!message) return
  selected.value = messageId
  if (message.unread) messages.value = messages.value.map((item) => (item.id === messageId ? { ...item, unread: false } : item))
  emit('open', { ...message, unread: false })
  // On a narrow screen the list has gone, so focus moves to the message.
  if (narrow.value) {
    await nextTick()
    reader.value?.focus()
  }
}

async function back() {
  const was = selected.value
  selected.value = null
  await nextTick()
  root.value?.querySelector<HTMLElement>(`.er-inbox-item[data-id="${was}"]`)?.focus()
}

async function remove(kind: 'archive' | 'delete') {
  const message = current.value
  if (!message) return
  const index = shown.value.indexOf(message)
  messages.value = messages.value.filter((item) => item.id !== message.id)
  status.value = kind === 'archive' ? `Archived “${message.subject}”.` : `Deleted “${message.subject}”.`
  if (kind === 'archive') emit('archive', message)
  else emit('delete', message)
  // On a wide screen the next message opens, as in most mail apps; on a narrow one it is back to the list.
  const next = narrow.value ? undefined : (shown.value[index] ?? shown.value[index - 1])
  selected.value = next?.id ?? null
  if (next?.unread) messages.value = messages.value.map((item) => (item.id === next.id ? { ...item, unread: false } : item))
  await nextTick()
  if (next) reader.value?.focus()
  else root.value?.querySelector<HTMLElement>('.er-inbox-item, .er-inbox-search input')?.focus()
}
</script>

<template>
  <!-- Named with aria-label: in the narrow reading view the title is not on screen to point at. -->
  <section ref="root" class="er-inbox" :data-narrow="narrow || undefined" :aria-label="title">
    <ResizablePanels v-if="!narrow" class="er-inbox-panels">
      <ResizablePanel :default-size="38" :min-size="25">
        <div class="er-inbox-pane">
          <div class="er-inbox-head">
            <component :is="titleAs" class="er-inbox-title">{{ title }}</component>
            <span class="er-inbox-count">{{ unread }} unread</span>
          </div>
          <Input v-model="query" class="er-inbox-search" type="search" aria-label="Search mail" placeholder="Search" />
          <InboxList :messages="shown" :selected="selected" @open="open" />
          <p v-if="!shown.length" class="er-inbox-none">{{ query ? 'No messages match.' : 'Nothing here. All caught up.' }}</p>
        </div>
      </ResizablePanel>
      <ResizableHandle label="Resize message list" />
      <ResizablePanel :min-size="35">
        <div class="er-inbox-pane er-inbox-pane-reader">
          <InboxReader
            v-if="current"
            ref="reader"
            :message="current"
            :heading-as="subjectLevel"
            @reply="emit('reply', current)"
            @archive="remove('archive')"
            @delete="remove('delete')"
          />
          <EmptyState v-else title="No message open" description="Choose one from the list to read it here." />
        </div>
      </ResizablePanel>
    </ResizablePanels>

    <div v-else class="er-inbox-pane">
      <InboxReader
        v-if="current"
        ref="reader"
        back
        :message="current"
        :heading-as="subjectLevel"
        @back="back"
        @reply="emit('reply', current)"
        @archive="remove('archive')"
        @delete="remove('delete')"
      />
      <template v-else>
        <div class="er-inbox-head">
          <component :is="titleAs" class="er-inbox-title">{{ title }}</component>
          <span class="er-inbox-count">{{ unread }} unread</span>
        </div>
        <Input v-model="query" class="er-inbox-search" type="search" aria-label="Search mail" placeholder="Search" />
        <InboxList :messages="shown" :selected="selected" @open="open" />
        <p v-if="!shown.length" class="er-inbox-none">{{ query ? 'No messages match.' : 'Nothing here. All caught up.' }}</p>
      </template>
    </div>

    <p role="status" class="er-inbox-sr">{{ status }}</p>
  </section>
</template>

<style>
@layer components {
  .er-inbox {
    position: relative;
    height: var(--er-inbox-height, 36rem);
    border: 1px solid var(--er-border);
    border-radius: var(--er-radius-lg);
    background: var(--er-background);
    overflow: clip;
  }

  .er-inbox-panels {
    height: 100%;
  }

  .er-inbox-pane {
    display: flex;
    flex-direction: column;
    gap: var(--er-space-3);
    height: 100%;
    padding: var(--er-space-4);
    overflow-y: auto;
  }

  .er-inbox-pane-reader {
    padding: var(--er-space-5) var(--er-space-6);
  }

  .er-inbox-pane-reader > .er-empty-state {
    margin: auto;
  }

  .er-inbox-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--er-space-4);
  }

  .er-inbox-title {
    margin: 0;
    color: var(--er-foreground);
    font-size: 1.125rem;
    font-weight: var(--er-weight-semibold);
  }

  .er-inbox-count {
    color: var(--er-muted-foreground);
    font-size: 0.8125rem;
  }

  .er-inbox-list {
    display: grid;
    gap: 0.125rem;
    margin: 0 calc(-1 * var(--er-space-2));
    padding: 0;
    list-style: none;
  }

  .er-inbox-item {
    display: grid;
    gap: 0.125rem;
    width: 100%;
    padding: calc(var(--er-space-unit) * 2.5) var(--er-space-3);
    border: 0;
    border-radius: var(--er-radius-md);
    background: transparent;
    color: var(--er-muted-foreground);
    font: inherit;
    font-size: 0.875rem;
    text-align: left;
    cursor: pointer;
  }

  .er-inbox-item:hover {
    background: var(--er-muted);
  }

  .er-inbox-item[aria-current='true'] {
    background: var(--er-accent);
    color: var(--er-accent-foreground);
  }

  .er-inbox-item:focus-visible {
    outline: 2px solid var(--er-ring);
    outline-offset: -2px;
  }

  .er-inbox-item-top {
    display: flex;
    justify-content: space-between;
    gap: var(--er-space-3);
  }

  .er-inbox-item-from,
  .er-inbox-item-subject {
    color: var(--er-foreground);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .er-inbox-item[data-unread] .er-inbox-item-from,
  .er-inbox-item[data-unread] .er-inbox-item-subject {
    font-weight: var(--er-weight-semibold);
  }

  /* A dot beside unread mail, so it does not rest on bold type alone. */
  .er-inbox-item[data-unread] .er-inbox-item-from::before {
    content: '';
    display: inline-block;
    width: 0.5rem;
    height: 0.5rem;
    margin-right: calc(var(--er-space-unit) * 1.5);
    border-radius: 50%;
    background: var(--er-primary);
    vertical-align: 0.0625rem;
  }

  .er-inbox-item-date {
    flex-shrink: 0;
    font-size: 0.75rem;
  }

  .er-inbox-item-preview {
    display: -webkit-box;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    line-height: 1.45;
  }

  .er-inbox-none {
    margin: var(--er-space-4) 0;
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
    text-align: center;
  }

  .er-inbox-reader {
    display: grid;
    gap: var(--er-space-4);
  }

  .er-inbox-toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--er-space-2);
  }

  .er-inbox-toolbar-actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--er-space-2);
    margin-left: auto;
  }

  .er-inbox-subject {
    margin: 0;
    color: var(--er-foreground);
    font-size: 1.25rem;
    font-weight: var(--er-weight-semibold);
    line-height: 1.3;
  }

  .er-inbox-subject:focus-visible {
    outline: 2px solid var(--er-ring);
    outline-offset: 4px;
  }

  .er-inbox-meta {
    display: flex;
    flex-wrap: wrap;
    gap: var(--er-space-1) var(--er-space-2);
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
  }

  .er-inbox-meta strong {
    color: var(--er-foreground);
    font-weight: var(--er-weight-medium);
  }

  .er-inbox-meta time {
    margin-left: auto;
  }

  .er-inbox-body {
    color: var(--er-foreground);
    line-height: 1.65;
    white-space: pre-line;
  }

  .er-inbox-body p {
    margin: 0 0 1em;
  }

  .er-inbox-sr {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
}
</style>
