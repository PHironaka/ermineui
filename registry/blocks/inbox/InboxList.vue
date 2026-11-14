<script setup lang="ts">
import type { MailMessage } from './sample-data'

defineProps<{
  messages: MailMessage[]
  selected?: string | null
}>()

defineEmits<{ open: [id: string] }>()

const preview = (body: string) => body.replace(/\s+/g, ' ').slice(0, 120)
</script>

<template>
  <ul class="er-inbox-list">
    <li v-for="message in messages" :key="message.id">
      <button
        type="button"
        class="er-inbox-item"
        :data-id="message.id"
        :data-unread="message.unread || undefined"
        :aria-current="message.id === selected ? 'true' : undefined"
        @click="$emit('open', message.id)"
      >
        <span class="er-inbox-item-top">
          <span class="er-inbox-item-from"><span v-if="message.unread" class="er-inbox-sr">Unread, </span>{{ message.from }}</span>
          <time class="er-inbox-item-date" :datetime="message.datetime">{{ message.date }}</time>
        </span>
        <span class="er-inbox-item-subject">{{ message.subject }}</span>
        <span class="er-inbox-item-preview">{{ preview(message.body) }}</span>
      </button>
    </li>
  </ul>
</template>
