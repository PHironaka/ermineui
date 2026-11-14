<script setup lang="ts">
import { computed, ref } from 'vue'
import { Button } from '../../ui/button'
import { Icon } from '../../ui/icon'
import type { MailMessage } from './sample-data'

const props = defineProps<{
  message: MailMessage
  headingAs: string
  /** Show the button back to the list, on a narrow screen. */
  back?: boolean
}>()

defineEmits<{ back: []; reply: []; archive: []; delete: [] }>()

const paragraphs = computed(() => props.message.body.split(/\n\s*\n/))
const heading = ref<HTMLElement | null>(null)

defineExpose({ focus: () => heading.value?.focus() })
</script>

<template>
  <article class="er-inbox-reader" :aria-labelledby="`er-inbox-subject-${message.id}`">
    <div class="er-inbox-toolbar">
      <Button v-if="back" variant="ghost" size="sm" @click="$emit('back')"><Icon name="arrow-left" /> Inbox</Button>
      <span class="er-inbox-toolbar-actions">
        <Button variant="outline" size="sm" @click="$emit('reply')">Reply</Button>
        <Button variant="outline" size="sm" @click="$emit('archive')">Archive</Button>
        <Button variant="outline" size="sm" @click="$emit('delete')">Delete</Button>
      </span>
    </div>
    <component :is="headingAs" :id="`er-inbox-subject-${message.id}`" ref="heading" class="er-inbox-subject" tabindex="-1">{{ message.subject }}</component>
    <p class="er-inbox-meta">
      <strong>{{ message.from }}</strong>
      <span v-if="message.email">&lt;{{ message.email }}&gt;</span>
      <time :datetime="message.datetime">{{ message.date }}</time>
    </p>
    <div class="er-inbox-body">
      <p v-for="(paragraph, index) in paragraphs" :key="index">{{ paragraph }}</p>
    </div>
  </article>
</template>
