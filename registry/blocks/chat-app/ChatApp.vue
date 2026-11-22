<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId } from 'vue'
import { Avatar } from '../../ui/avatar'
import { Button } from '../../ui/button'
import { ChatComposer, ChatMessage, ChatThread } from '../../ui/chat'
import { EmptyState } from '../../ui/empty-state'
import { Icon } from '../../ui/icon'
import { sampleConversations, type ChatAppMessage, type ChatConversation } from './sample-data'

const props = withDefaults(
  defineProps<{
    title?: string
    titleAs?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5'
    /** Below this width, in px, the list and the conversation take turns instead of sitting side by side. */
    narrowBelow?: number
    /** Someone in the open conversation is writing. */
    typing?: boolean
  }>(),
  { title: 'Messages', titleAs: 'h2', narrowBelow: 640 },
)

const emit = defineEmits<{
  /** The reader sent a message. It is added with status "sending"; set its status once your server has it. */
  send: [conversation: ChatConversation, message: ChatAppMessage]
  /** A conversation was opened, and its unread count cleared. */
  open: [conversation: ChatConversation]
}>()

const conversations = defineModel<ChatConversation[]>('conversations', {
  default: () => sampleConversations.map((conversation) => ({ ...conversation, messages: [...conversation.messages] })),
})
/** The id of the open conversation. */
const selected = defineModel<string | null>('selected', { default: null })

const id = useId()
const root = ref<HTMLElement | null>(null)
const current = computed(() => conversations.value.find((conversation) => conversation.id === selected.value))
const level = computed(() => `h${Math.min(Number(props.titleAs.slice(1)) + 1, 6)}`)
const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
const last = (conversation: ChatConversation) => conversation.messages.at(-1)

const narrow = ref(false)
let observer: ResizeObserver | undefined
onMounted(() => {
  observer = new ResizeObserver(([entry]) => (narrow.value = (entry?.contentRect.width ?? Infinity) < props.narrowBelow))
  if (root.value) observer.observe(root.value)
})
onBeforeUnmount(() => observer?.disconnect())

function update(conversationId: string, change: (conversation: ChatConversation) => ChatConversation) {
  conversations.value = conversations.value.map((conversation) => (conversation.id === conversationId ? change(conversation) : conversation))
}

async function open(conversationId: string) {
  selected.value = conversationId
  update(conversationId, (conversation) => ({ ...conversation, unread: 0 }))
  if (current.value) emit('open', current.value)
  await nextTick()
  // The box to write in is where the reader will most likely go next.
  root.value?.querySelector<HTMLElement>('.er-chat-app-conversation textarea')?.focus()
}

async function back() {
  const was = selected.value
  selected.value = null
  await nextTick()
  root.value?.querySelector<HTMLElement>(`.er-chat-app-item[data-id="${was}"]`)?.focus()
}

let count = 0
function send(text: string) {
  const conversation = current.value
  if (!conversation) return
  const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  const message: ChatAppMessage = { id: `${conversation.id}-new-${++count}`, text, mine: true, time, status: 'sending' }
  update(conversation.id, (item) => ({ ...item, messages: [...item.messages, message] }))
  emit('send', conversation, message)
}
</script>

<template>
  <section ref="root" class="er-chat-app" :data-narrow="narrow || undefined" :data-open="current ? '' : undefined" :aria-labelledby="`${id}-title`">
    <div class="er-chat-app-side">
      <component :is="titleAs" :id="`${id}-title`" class="er-chat-app-title">{{ title }}</component>
      <ul class="er-chat-app-list">
        <li v-for="conversation in conversations" :key="conversation.id">
          <button
            type="button"
            class="er-chat-app-item"
            :data-id="conversation.id"
            :aria-current="conversation.id === selected ? 'true' : undefined"
            @click="open(conversation.id)"
          >
            <Avatar :src="conversation.avatar" size="sm">{{ initials(conversation.name) }}</Avatar>
            <span class="er-chat-app-item-text">
              <span class="er-chat-app-item-name">{{ conversation.name }}</span>
              <span class="er-chat-app-item-last">
                <template v-if="last(conversation)?.mine">You: </template>{{ last(conversation)?.text }}
              </span>
            </span>
            <span v-if="conversation.unread" class="er-chat-app-unread">
              {{ conversation.unread }}<span class="er-chat-app-sr"> unread</span>
            </span>
          </button>
        </li>
      </ul>
    </div>

    <div class="er-chat-app-main">
      <div v-if="current" class="er-chat-app-conversation">
        <div class="er-chat-app-head">
          <Button v-if="narrow" variant="ghost" size="icon" aria-label="All conversations" @click="back"><Icon name="arrow-left" /></Button>
          <Avatar :src="current.avatar" size="sm">{{ initials(current.name) }}</Avatar>
          <component :is="level" class="er-chat-app-name">{{ current.name }}</component>
        </div>
        <ChatThread :key="current.id" class="er-chat-app-thread" :label="`Conversation with ${current.name}`" :typing="typing" :typing-label="`${current.name} is typing…`">
          <ChatMessage
            v-for="message in current.messages"
            :key="message.id"
            :mine="message.mine"
            :author="message.author"
            :time="message.time"
            :status="message.mine ? message.status : undefined"
          >
            {{ message.text }}
          </ChatMessage>
        </ChatThread>
        <div class="er-chat-app-composer">
          <ChatComposer :label="`Message to ${current.name}`" @send="send" />
        </div>
      </div>
      <EmptyState v-else title="No conversation open" description="Choose one from the list to read and reply." />
    </div>
  </section>
</template>

<style>
@layer components {
  .er-chat-app {
    display: grid;
    grid-template-columns: minmax(14rem, 1fr) 2fr;
    height: var(--er-chat-app-height, 34rem);
    border: 1px solid var(--er-border);
    border-radius: var(--er-radius-lg);
    background: var(--er-background);
    overflow: clip;
  }

  /* Narrow: one pane at a time, the list until a conversation is open. */
  .er-chat-app[data-narrow] {
    grid-template-columns: 1fr;
  }

  .er-chat-app[data-narrow][data-open] .er-chat-app-side,
  .er-chat-app[data-narrow]:not([data-open]) .er-chat-app-main {
    display: none;
  }

  .er-chat-app-side {
    display: flex;
    flex-direction: column;
    gap: var(--er-space-3);
    min-height: 0;
    padding: var(--er-space-4) var(--er-space-2);
    border-right: 1px solid var(--er-border);
    overflow-y: auto;
  }

  .er-chat-app[data-narrow] .er-chat-app-side {
    border-right: 0;
  }

  .er-chat-app-title {
    margin: 0;
    padding: 0 var(--er-space-2);
    color: var(--er-foreground);
    font-size: 1.125rem;
    font-weight: var(--er-weight-semibold);
  }

  .er-chat-app-list {
    display: grid;
    gap: 0.125rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .er-chat-app-item {
    display: flex;
    align-items: center;
    gap: var(--er-space-3);
    width: 100%;
    padding: calc(var(--er-space-unit) * 2.5) var(--er-space-2);
    border: 0;
    border-radius: var(--er-radius-md);
    background: transparent;
    color: var(--er-foreground);
    font: inherit;
    font-size: 0.875rem;
    text-align: left;
    cursor: pointer;
  }

  .er-chat-app-item:hover {
    background: var(--er-muted);
  }

  .er-chat-app-item[aria-current='true'] {
    background: var(--er-accent);
    color: var(--er-accent-foreground);
  }

  .er-chat-app-item:focus-visible {
    outline: 2px solid var(--er-ring);
    outline-offset: -2px;
  }

  .er-chat-app-item-text {
    display: grid;
    flex: 1;
    min-width: 0;
  }

  .er-chat-app-item-name {
    font-weight: var(--er-weight-medium);
  }

  .er-chat-app-item-last {
    overflow: hidden;
    color: var(--er-muted-foreground);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .er-chat-app-unread {
    min-width: 1.25rem;
    padding: 0.125rem calc(var(--er-space-unit) * 1.5);
    border-radius: 999px;
    background: var(--er-primary);
    color: var(--er-primary-foreground);
    font-size: 0.75rem;
    font-weight: var(--er-weight-semibold);
    text-align: center;
  }

  .er-chat-app-main {
    display: flex;
    min-width: 0;
    min-height: 0;
  }

  .er-chat-app-main > .er-empty-state {
    margin: auto;
  }

  .er-chat-app-conversation {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
  }

  .er-chat-app-head {
    display: flex;
    align-items: center;
    gap: calc(var(--er-space-unit) * 2.5);
    padding: calc(var(--er-space-unit) * 2.5) var(--er-space-4);
    border-bottom: 1px solid var(--er-border);
  }

  .er-chat-app-name {
    margin: 0;
    color: var(--er-foreground);
    font-size: 1rem;
    font-weight: var(--er-weight-semibold);
  }

  .er-chat-app-thread {
    flex: 1;
    min-height: 0;
  }

  .er-chat-app-composer {
    padding: var(--er-space-3);
    border-top: 1px solid var(--er-border);
  }

  .er-chat-app-sr {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
}
</style>
