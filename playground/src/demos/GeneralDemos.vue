<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { Avatar } from '../../../registry/ui/avatar'
import { Button } from '../../../registry/ui/button'
import { ChatComposer, ChatMessage, ChatThread } from '../../../registry/ui/chat'
import { CommentThread, type CommentNode } from '../../../registry/ui/comment-thread'
import { DiffViewer } from '../../../registry/ui/diff-viewer'
import { EmojiPicker } from '../../../registry/ui/emoji-picker'
import { IdleScreen } from '../../../registry/ui/idle-screen'
import { ImageCropper } from '../../../registry/ui/image-cropper'
import { PasswordInput } from '../../../registry/ui/input-group'
import { InlineEdit } from '../../../registry/ui/inline-edit'
import { JsonViewer } from '../../../registry/ui/json-viewer'
import { Label } from '../../../registry/ui/label'
import { Markdown } from '../../../registry/ui/markdown'
import { Marquee } from '../../../registry/ui/marquee'
import { MediaPlayer } from '../../../registry/ui/media-player'
import { matchMentions, MentionInput, type MentionItem } from '../../../registry/ui/mention-input'
import { Meter } from '../../../registry/ui/meter'
import { NotificationCenter, type NotificationItem } from '../../../registry/ui/notification-center'
import { PasswordStrength } from '../../../registry/ui/password-strength'
import { PhoneInput } from '../../../registry/ui/phone-input'
import { RichTextEditor } from '../../../registry/ui/rich-text-editor'
import { SegmentedControl, SegmentedControlItem } from '../../../registry/ui/segmented-control'
import { Slider } from '../../../registry/ui/slider'
import { SortableList } from '../../../registry/ui/sortable-list'
import { Switch } from '../../../registry/ui/switch'
import { TableOfContents } from '../../../registry/ui/table-of-contents'
import { ThemeToggle, useTheme } from '../../../registry/ui/theme-toggle'
import { Toolbar, ToolbarButton, ToolbarSeparator } from '../../../registry/ui/toolbar'
import Demo from '../Demo.vue'
import { Banner } from '../../../registry/ui/banner'
import { BottomNav, BottomNavItem } from '../../../registry/ui/bottom-nav'
import { Countdown } from '../../../registry/ui/countdown'
import { DescriptionItem, DescriptionList } from '../../../registry/ui/description-list'
import { Lightbox, type LightboxImage } from '../../../registry/ui/lightbox'
import { OfflineBanner } from '../../../registry/ui/offline-banner'
import { Status } from '../../../registry/ui/status'

// Idle screen. Off until asked for, so the playground does not cover itself while someone reads it.
const idleWatching = ref(false)
const idleOpen = ref(false)
const idleEvent = ref('not shown yet')
function idleBack(away: number) {
  idleEvent.value = `back after ${Math.round(away / 1000)} s`
}

// Theme toggle: themes only the preview panel, under its own key, so the playground's own theme is left alone.
const previewTheme = useTheme({ storageKey: 'ermine-playground-preview', target: () => document.getElementById('theme-preview') })

// Sortable list
const setlist = ref([
  { id: 'a', title: 'Low tide', length: '3:41' },
  { id: 'b', title: 'Paper lanterns', length: '4:12' },
  { id: 'c', title: 'Northbound', length: '2:58' },
  { id: 'd', title: 'Glass harbour', length: '5:03' },
])
const chores = ref(['Water the plants', 'Take out recycling', 'Book the dentist'])

// Mention input: people from a list, and tags from a pretend server that answers after a short wait.
const people: MentionItem[] = [
  { id: 'ada', label: 'Ada Lovelace', description: 'Design' },
  { id: 'grace', label: 'Grace Hopper', description: 'Platform' },
  { id: 'alan', label: 'Alan Turing', description: 'Research' },
  { id: 'katherine', label: 'Katherine Johnson', description: 'Data' },
  { id: 'margaret', label: 'Margaret Hamilton', description: 'Release' },
]
const tags = ['bug', 'billing', 'blocked', 'design', 'docs', 'release'].map((tag) => ({ id: tag, label: tag }))
function suggestMention(query: string, trigger: string): MentionItem[] | Promise<MentionItem[]> {
  if (trigger === '@') return matchMentions(people, query)
  return new Promise((resolve) => setTimeout(() => resolve(tags.filter((tag) => tag.label.startsWith(query.toLowerCase()))), 150))
}
const mentionText = ref('')
const lastMention = ref('none yet')

// Inline edit: the project name is checked against names "already taken", after a short wait as if asking a server.
const projectTitle = ref('Northwind storefront')
const projectSummary = ref('')
const inlineEvent = ref('nothing saved yet')
function checkProjectTitle(value: string): Promise<string | undefined> {
  return new Promise((resolve) =>
    setTimeout(() => resolve(!value ? 'A project needs a name.' : ['admin', 'test'].includes(value.toLowerCase()) ? `“${value}” is taken.` : undefined), 100),
  )
}

// Table of contents
const tocSection = ref('none')

// Phone input and password strength
const phone = ref('')
const password = ref('')

// Toolbar and meter
const align = ref('left')
const toolbarEvent = ref('nothing pressed')
const storage = ref(42)
const battery = ref(18)
const gigabytes = (value: number, max: number) => `${value} GB of ${max} GB`

// Rich text editor
const article = ref('<p>Thrown by hand and <strong>glazed twice</strong>, so no two are quite alike.</p>')

// Markdown
const markdown = `# Release notes

Version **0.4** adds a *lot*. See the [changelog](#markdown) for everything.

- [x] Shop blocks
- [ ] Dark mode screenshots
- Mobile components
  - Action sheet
  - Swipe actions

| Component | Size |
|-----------|-----:|
| Markdown  | 4 kB |
| Chat      | 3 kB |

\`\`\`sh
npx ermine add markdown
\`\`\`

> Text from strangers is safe: <script>alert(1)<\/script> stays text.`

// Emoji picker
const emojiChosen = ref('nothing chosen')
const emojiRecent = ref<string[]>([])

// Image cropper: a stand-in landscape photograph drawn as SVG.
const landscape = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><rect width="600" height="400" fill="#cfe0ea"/><circle cx="460" cy="90" r="44" fill="#f3d27a"/><path d="M0 300l140-150 110 110 90-80 260 200v20H0Z" fill="#6f8a5b"/><path d="M0 340l200-90 180 70 220-60v140H0Z" fill="#48603c"/></svg>',
)}`
const cropper = ref<InstanceType<typeof ImageCropper> | null>(null)
const cropState = ref({ x: 0, y: 0, zoom: 1 })
const cropResult = ref('not cropped yet')
async function crop() {
  const blob = await cropper.value?.crop({ width: 256, type: 'image/png' })
  cropResult.value = blob ? `cropped to a ${blob.type} of ${blob.size > 0 ? 'some' : 'no'} bytes` : 'could not crop'
}

// Chat
interface Message {
  id: number
  text: string
  mine?: boolean
  time: string
  status?: 'sending' | 'sent' | 'read' | 'failed'
}
const messages = ref<Message[]>([
  { id: 1, text: 'Hi! My order says delivered but nothing has arrived.', mine: true, time: '14:02', status: 'read' },
  { id: 2, text: 'Sorry about that. Let me look into it — do you have the order number?', time: '14:03' },
])
const typing = ref(false)
let replyTimer: ReturnType<typeof setTimeout> | undefined
function sendMessage(text: string) {
  messages.value.push({ id: messages.value.length + 1, text, mine: true, time: '14:05', status: 'sent' })
  typing.value = true
  clearTimeout(replyTimer)
  replyTimer = setTimeout(() => {
    typing.value = false
    messages.value.push({ id: messages.value.length + 1, text: 'Thanks, found it. A replacement is on its way.', time: '14:06' })
  }, 900)
}

// Comment thread
const comments = ref<CommentNode[]>([
  {
    id: 'c1',
    author: 'Maya Robinson',
    body: 'Does the glaze hold up in the dishwasher?',
    date: '2026-09-14',
    replies: [{ id: 'c2', author: 'Hearth & Kiln', badge: 'Staff', body: 'It does. We have run ours daily for two years.', date: '2026-09-15' }],
  },
  { id: 'c3', author: 'Ines Kovač', body: 'Bought four. Each one is slightly different, which is the charm.', date: '2026-08-02', canDelete: true },
])
let commentId = 10
function addComment(text: string) {
  comments.value = [{ id: `c${commentId++}`, author: 'You', body: text, date: '2026-10-12', canDelete: true }, ...comments.value]
}
function addReply(text: string, parent: CommentNode) {
  const add = (list: CommentNode[]): CommentNode[] =>
    list.map((comment) => (comment.id === parent.id ? { ...comment, replies: [...(comment.replies ?? []), { id: `c${commentId++}`, author: 'You', body: text, date: '2026-10-12', canDelete: true }] } : { ...comment, replies: add(comment.replies ?? []) }))
  comments.value = add(comments.value)
}
function deleteComment(target: CommentNode) {
  const drop = (list: CommentNode[]): CommentNode[] => list.filter((comment) => comment.id !== target.id).map((comment) => ({ ...comment, replies: drop(comment.replies ?? []) }))
  comments.value = drop(comments.value)
}

// Notification centre and marquee
const notifications = ref<NotificationItem[]>([
  { id: 'n1', title: 'Deployment failed', body: 'northwind-storefront · 4f2c9a1', time: '2 minutes ago' },
  { id: 'n2', title: 'Ines invited you to Checkout', time: '1 hour ago' },
  { id: 'n3', title: 'Your invoice for September is ready', time: 'Yesterday', read: true },
])
const notificationEvent = ref('nothing opened')
const customers = ['Northwind', 'Hearth & Kiln', 'Lumen Works', 'Fell & Co', 'Alder Row', 'Northfold']
const marqueePaused = ref(false)

// JSON viewer and diff viewer
const payload = {
  id: 'ord_10482',
  paid: true,
  total: 139.97,
  coupon: null,
  customer: { name: 'Maya Robinson', email: 'maya@example.com' },
  items: [
    { sku: 'mug-sand', quantity: 2 },
    { sku: 'throw-moss', quantity: 1 },
  ],
}
const diffView = ref('unified')
const configBefore = `export default {
  region: 'fra1',
  framework: 'nuxt',
  build: {
    command: 'npm run build',
    cache: false,
  },
  previews: true,
}`
const configAfter = `export default {
  region: 'fra1',
  framework: 'nuxt',
  build: {
    command: 'npm run build',
    cache: true,
    timeout: 600,
  },
}`

// Media player: three seconds of a quiet tone, made here so the demo needs no file and no network.
const tone = ref<string>()
const mediaEvent = ref('not played yet')
onMounted(() => {
  const rate = 8000
  const samples = rate * 3
  const buffer = new ArrayBuffer(44 + samples * 2)
  const data = new DataView(buffer)
  const text = (offset: number, value: string) => [...value].forEach((character, index) => data.setUint8(offset + index, character.charCodeAt(0)))
  text(0, 'RIFF')
  data.setUint32(4, 36 + samples * 2, true)
  text(8, 'WAVEfmt ')
  data.setUint32(16, 16, true)
  data.setUint16(20, 1, true)
  data.setUint16(22, 1, true)
  data.setUint32(24, rate, true)
  data.setUint32(28, rate * 2, true)
  data.setUint16(32, 2, true)
  data.setUint16(34, 16, true)
  text(36, 'data')
  data.setUint32(40, samples * 2, true)
  for (let index = 0; index < samples; index++) data.setInt16(44 + index * 2, Math.sin((index / rate) * 2 * Math.PI * 330) * 2500, true)
  tone.value = URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }))
})
onBeforeUnmount(() => {
  clearTimeout(replyTimer)
  if (tone.value) URL.revokeObjectURL(tone.value)
})

// Banner
const demoBannerOpen = ref(true)

// Bottom nav: shown in place here, not pinned to the window.
const tab = ref('home')

// Countdown: to the next whole hour, three hours on.
const launchAt = (() => {
  const at = new Date()
  at.setHours(at.getHours() + 3, 0, 0, 0)
  return at.toISOString()
})()

// Lightbox: three pictures drawn as SVG, so the demo needs no files.
const picture = (sky: string, ground: string, label: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 533"><rect width="800" height="533" fill="${sky}"/><path d="M0 380 Q200 300 400 360 T800 340 V533 H0Z" fill="${ground}"/><text x="40" y="80" font-family="sans-serif" font-size="36" fill="white">${label}</text></svg>`)}`
const gallery: LightboxImage[] = [
  { src: picture('#0ea5e9', '#166534', 'Harbour'), alt: 'The harbour at noon, under a clear sky' },
  { src: picture('#f97316', '#7c2d12', 'Dunes'), alt: 'Sand dunes at sunset' },
  { src: picture('#6366f1', '#1e1b4b', 'Ridge'), alt: 'A mountain ridge at dusk' },
]
const lightboxOpen = ref(false)
const lightboxIndex = ref(1)
function openPicture(index: number) {
  lightboxIndex.value = index
  lightboxOpen.value = true
}
</script>

<template>
  <Demo name="phone-input" also="password-strength" title="Phone input and Password strength" description="A calling code and a number as one international value, laid out the way that country writes it; and a bar and a word for how strong a password is, with the rules ticked off.">
    <div class="stack">
      <div class="field">
        <Label for="phone-demo">Phone</Label>
        <PhoneInput id="phone-demo" v-model="phone" placeholder="(555) 010-0199" />
      </div>
      <div class="field">
        <Label for="strength-demo">New password</Label>
        <PasswordInput id="strength-demo" v-model="password" autocomplete="new-password" />
        <PasswordStrength :password="password" />
      </div>
      <p class="readout">phone: {{ phone || '—' }}</p>
    </div>
  </Demo>

  <Demo name="toolbar" also="meter" title="Toolbar and Meter" description="A row of controls that takes one stop in the tab order, with the arrow keys moving between them; and a bar for a reading in a known range that changes colour past the levels you call low and high.">
    <div class="stack">
      <Toolbar label="Text alignment">
        <ToolbarButton label="Align left" :pressed="align === 'left'" @click="align = 'left'">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h10M4 18h13" /></svg>
        </ToolbarButton>
        <ToolbarButton label="Align centre" :pressed="align === 'centre'" @click="align = 'centre'">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M7 12h10M5 18h14" /></svg>
        </ToolbarButton>
        <ToolbarButton label="Align right" :pressed="align === 'right'" @click="align = 'right'">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M10 12h10M7 18h13" /></svg>
        </ToolbarButton>
        <ToolbarSeparator />
        <ToolbarButton @click="toolbarEvent = 'copied'">Copy</ToolbarButton>
        <ToolbarButton disabled>Paste</ToolbarButton>
        <ToolbarButton @click="toolbarEvent = 'cleared'">Clear</ToolbarButton>
      </Toolbar>
      <p class="readout">align: {{ align }} · {{ toolbarEvent }}</p>
      <Meter label="Storage used" :value="storage" :max="64" :low="32" :high="56" optimum="low" :format="gigabytes" />
      <Slider v-model="storage" :max="64" aria-label="Storage used, in GB" />
      <Meter label="Battery" :value="battery" :low="20" :high="60" optimum="high" />
      <Slider v-model="battery" aria-label="Battery, in percent" />
    </div>
  </Demo>

  <Demo name="rich-text-editor" title="Rich text editor" description="Bold, italic, headings, lists, quotes and links, giving back clean HTML. What is pasted in loses its fonts and colours on the way.">
    <div class="stack">
      <RichTextEditor v-model="article" label="Product description" placeholder="Describe the product" />
      <p class="readout" style="overflow-wrap: anywhere">{{ article || 'empty' }}</p>
    </div>
  </Demo>

  <Demo name="markdown" title="Markdown" description="Markdown shown as styled content: headings, lists, task lists, tables, code and links. Everything in the source is escaped, so text from other people is safe to show.">
    <div class="stack"><Markdown :source="markdown" :heading-offset="2" /></div>
  </Demo>

  <Demo name="emoji-picker" title="Emoji picker" description="Emoji in groups with a search box. Arrow keys move through them, and each one is named for screen readers.">
    <div class="stack" style="justify-items: center">
      <EmojiPicker v-model:recent="emojiRecent" @select="(emoji, name) => (emojiChosen = `${emoji} ${name}`)" />
      <p class="readout">{{ emojiChosen }}</p>
    </div>
  </Demo>

  <Demo name="image-cropper" title="Image cropper" description="Drag the picture into place behind a fixed frame, zoom with the slider, a pinch or the wheel, then cut it out as a file. Arrow keys move it too.">
    <div class="stack" style="max-width: 18rem">
      <ImageCropper ref="cropper" v-model="cropState" :src="landscape" round label="Position your profile picture" />
      <div class="row">
        <Button size="sm" @click="crop">Crop</Button>
        <Button size="sm" variant="outline" @click="cropper?.reset()">Reset</Button>
      </div>
      <p class="readout">zoom {{ cropState.zoom.toFixed(2) }} · moved {{ Math.round(cropState.x) }}, {{ Math.round(cropState.y) }} · {{ cropResult }}</p>
    </div>
  </Demo>

  <Demo name="chat" title="Chat" description="A conversation as bubbles that stays scrolled to the newest message unless you have scrolled up to read. Enter sends; Shift and Enter starts a new line.">
    <div class="stack">
      <div class="chat-frame">
        <ChatThread label="Chat with support" :typing="typing" typing-label="Support is typing…">
          <ChatMessage v-for="message in messages" :key="message.id" :mine="message.mine" :author="message.mine ? undefined : 'Support'" :time="message.time" :status="message.status">
            <template v-if="!message.mine" #avatar><Avatar size="sm">S</Avatar></template>
            {{ message.text }}
          </ChatMessage>
        </ChatThread>
        <div class="chat-frame-composer"><ChatComposer label="Message to support" @send="sendMessage" /></div>
      </div>
      <p class="readout">{{ messages.length }} messages</p>
    </div>
  </Demo>

  <Demo name="comment-thread" title="Comment thread" description="Comments with replies nested under them. A reply box opens under any comment, and only one is open at a time.">
    <div class="stack">
      <CommentThread :comments="comments" title-as="h3" @submit="addComment" @reply="addReply" @delete="deleteComment" />
    </div>
  </Demo>

  <Demo name="notification-center" also="marquee" title="Notification centre and Marquee" description="A bell with a count of what is unread, opening a list that marks each one read as it is pressed; and a row of names drifting past in a loop, with a pause button, that stands still when motion is reduced.">
    <div class="stack">
      <div class="row">
        <NotificationCenter v-model:items="notifications" @select="notificationEvent = `opened: ${$event.title}`" @read-all="notificationEvent = 'all marked as read'">
          <template #footer><a class="text-link" href="#notification-center">Notification settings</a></template>
        </NotificationCenter>
        <span class="readout" data-readout="notification-center">{{ notificationEvent }} · {{ notifications.filter((item) => !item.read).length }} unread</span>
      </div>
      <Marquee v-model:paused="marqueePaused" label="Customers">
        <span v-for="customer in customers" :key="customer" class="marquee-name">{{ customer }}</span>
      </Marquee>
      <p class="readout">marquee paused: {{ marqueePaused }}</p>
    </div>
  </Demo>

  <Demo name="json-viewer" also="diff-viewer" title="JSON viewer and Diff viewer" description="Any value as a tree you can open and close; and two versions of a text compared line by line, in one column or side by side." wide>
    <div class="stack" style="max-width: 44rem">
      <JsonViewer :value="payload" label="Order" :expand-depth="1" />
      <div class="row-between">
        <SegmentedControl v-model="diffView" label="Diff layout" size="sm">
          <SegmentedControlItem value="unified">Unified</SegmentedControlItem>
          <SegmentedControlItem value="split">Split</SegmentedControlItem>
        </SegmentedControl>
      </div>
      <DiffViewer :before="configBefore" :after="configAfter" :view="diffView === 'split' ? 'split' : 'unified'" title="ermine.config.ts" :context="2" />
    </div>
  </Demo>

  <Demo name="media-player" title="Media player" description="Audio or video with its own controls: play, seek, volume and speed, all reachable by keyboard. K or Space plays, M mutes, and the arrow keys skip five seconds.">
    <div class="stack" style="max-width: 30rem">
      <MediaPlayer v-if="tone" kind="audio" title="Three seconds of a test tone" :src="tone" preload="auto" @play="mediaEvent = 'playing'" @pause="mediaEvent = 'paused'" @ended="mediaEvent = 'finished'" />
      <p class="readout">{{ mediaEvent }}</p>
    </div>
  </Demo>
  <Demo name="theme-toggle" title="Theme toggle" description="Light, dark or whatever the system says, as one icon button or three choices. The choice is remembered and kept in step across tabs; here it themes only the panel below.">
    <div class="stack">
      <div class="row">
        <ThemeToggle storage-key="ermine-playground-preview" target="#theme-preview" label="Dark preview" />
        <ThemeToggle variant="segmented" storage-key="ermine-playground-preview" target="#theme-preview" label="Preview theme" />
        <ThemeToggle variant="segmented" icons-only size="sm" storage-key="ermine-playground-preview" target="#theme-preview" label="Preview theme, icons" />
      </div>
      <div id="theme-preview" class="theme-preview">
        <strong>Northwind deploys</strong>
        <p>Three builds waiting, one failed.</p>
        <Button size="sm">Open</Button>
      </div>
      <p class="readout">choice: {{ previewTheme.choice.value }} · showing: {{ previewTheme.resolved.value }}</p>
    </div>
  </Demo>
  <Demo name="sortable-list" title="Sortable list" description="Rows to put in order by dragging the grip, with a mouse, a pen or a finger, or with Alt and the arrow keys. Every move is read out to screen readers.">
    <div class="stack">
      <SortableList v-model="setlist" label="Set list">
        <template #default="{ item }">
          <div class="row-between"><span>{{ item.title }}</span><span class="hint">{{ item.length }}</span></div>
        </template>
      </SortableList>
      <p class="readout">{{ setlist.map((song) => song.title).join(' · ') }}</p>
      <p class="hint">Or drag the whole row:</p>
      <SortableList v-model="chores" label="Chores" :handle="false" />
      <p class="readout">{{ chores.join(' · ') }}</p>
    </div>
  </Demo>
  <Demo name="mention-input" title="Mention input" description="Type @ for a person or # for a tag. Suggestions open beside what you typed; the arrow keys choose and Enter or Tab puts the name in. Tags come from a pretend server.">
    <div class="field">
      <Label for="mention-note">Note</Label>
      <MentionInput id="mention-note" v-model="mentionText" :triggers="['@', '#']" :suggest="suggestMention" placeholder="Ask @Grace about the #release…" @mention="lastMention = `${$event.trigger}${$event.item.id}`" />
    </div>
    <p class="readout">last: {{ lastMention }}</p>
  </Demo>
  <Demo name="inline-edit" title="Inline edit" description="A value shown as text that turns into a box when pressed. Enter saves, Escape puts it back, and leaving the box saves. The name is checked first: try &quot;admin&quot;.">
    <div class="stack">
      <h3 class="inline-edit-title"><InlineEdit v-model="projectTitle" label="Project name" :validate="checkProjectTitle" @save="(value, previous) => (inlineEvent = `renamed ${previous} → ${value}`)" @cancel="inlineEvent = 'cancelled'" /></h3>
      <InlineEdit v-model="projectSummary" label="Summary" placeholder="Add a summary" multiline @save="inlineEvent = 'summary saved'" />
      <p class="readout">{{ inlineEvent }}</p>
    </div>
  </Demo>
  <Demo name="table-of-contents" title="Table of contents" description="An &quot;on this page&quot; list gathered from the headings, marking the section being read as the page scrolls. Here the article scrolls in its own box." wide>
    <div class="toc-demo">
      <TableOfContents content="#toc-article" scroll-root="#toc-article" @change="tocSection = $event ?? 'none'" />
      <article id="toc-article" class="toc-article" tabindex="0" aria-label="Care guide">
        <h2>Unpacking</h2>
        <p v-for="n in 2" :key="n">Lift each piece out by its base, never by the rim. Keep the box for a season in case anything needs to travel back to the studio.</p>
        <h2>Washing</h2>
        <p>Warm water and a soft sponge. Glazed pieces are dishwasher safe on the top rack; raw clay is not.</p>
        <h3>Stains</h3>
        <p v-for="n in 2" :key="n">Tea leaves a ring on unglazed feet. A paste of baking soda lifts it overnight without scratching the surface.</p>
        <h3>Crazing</h3>
        <p>Fine lines in the glaze are part of how it cooled. They are not cracks and will not spread.</p>
        <h2>Repairs</h2>
        <p v-for="n in 3" :key="n">Send us a photograph of the break. Most chips can be filled with gold in the kintsugi way, which takes about six weeks.</p>
      </article>
    </div>
    <p class="readout">reading: {{ tocSection }}</p>
  </Demo>
  <Demo name="idle-screen" title="Idle screen" description="Covers the page after a stretch with no mouse, keyboard or touch, time in other tabs included, and says when the reader went away. Five minutes unless set; ten seconds here.">
    <div class="stack">
      <div class="row-between">
        <Label for="idle-watching">Show after 10 seconds with no activity</Label>
        <Switch id="idle-watching" v-model="idleWatching" />
      </div>
      <div class="row">
        <Button variant="outline" @click="idleOpen = true">Show it now</Button>
      </div>
      <p class="readout">{{ idleEvent }}</p>
      <IdleScreen v-model:open="idleOpen" :timeout="10_000" :disabled="!idleWatching" @resume="idleBack" />
    </div>
  </Demo>

  <Demo name="banner" title="Banner" description="A strip across the top of a page for news or a warning, in five tones, that can be closed.">
    <div class="stack" style="max-width: none">
      <Banner v-model:open="demoBannerOpen" variant="info" dismissible label="Maintenance notice">
        Scheduled maintenance on Sunday from 02:00 to 03:00 UTC.
        <template #action><a href="#maintenance">Details</a></template>
      </Banner>
      <Banner variant="warning" label="Trial notice">Your trial ends in 3 days.</Banner>
      <Button v-if="!demoBannerOpen" variant="outline" size="sm" @click="demoBannerOpen = true">Show the banner again</Button>
    </div>
  </Demo>

  <Demo name="bottom-nav" title="Bottom nav" description="The tab bar along the bottom of a phone app: icons with labels, the current one marked, and a count where needed. Pinned to the window in an app; in place here.">
    <div class="stack">
      <BottomNav :fixed="false" label="App sections">
        <BottomNavItem label="Home" href="#bottom-nav" :current="tab === 'home'" @click="tab = 'home'">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z" /></svg>
        </BottomNavItem>
        <BottomNavItem label="Search" href="#bottom-nav" :current="tab === 'search'" @click="tab = 'search'">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        </BottomNavItem>
        <BottomNavItem label="Cart" href="#bottom-nav" :current="tab === 'cart'" :badge="2" badge-label="items in cart" @click="tab = 'cart'">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1" /><circle cx="18" cy="20" r="1" /><path d="M2 3h3l2.7 12.4a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.6L21 7H6" /></svg>
        </BottomNavItem>
        <BottomNavItem label="Account" href="#bottom-nav" :current="tab === 'account'" @click="tab = 'account'">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>
        </BottomNavItem>
      </BottomNav>
      <p class="readout">tab: {{ tab }}</p>
    </div>
  </Demo>

  <Demo name="countdown" title="Countdown" description="Hours, minutes and seconds to a moment, read out as words on request rather than every second.">
    <div class="stack">
      <Countdown :to="launchAt" label="Time until the sale starts" done-text="The sale has started" />
    </div>
  </Demo>

  <Demo name="description-list" title="Description list" description="Labels and their values, in rows with a line between them or stacked in columns.">
    <div class="stack" style="max-width: 32rem">
      <DescriptionList>
        <DescriptionItem label="Project">northwind-storefront</DescriptionItem>
        <DescriptionItem label="Framework">Nuxt 4</DescriptionItem>
        <DescriptionItem label="Region">Frankfurt (fra1)</DescriptionItem>
        <DescriptionItem label="Last deploy">12 minutes ago, by Farah</DescriptionItem>
      </DescriptionList>
      <DescriptionList layout="stacked" :columns="3">
        <DescriptionItem label="Requests">1.2M</DescriptionItem>
        <DescriptionItem label="Errors">0.04%</DescriptionItem>
        <DescriptionItem label="P95">182 ms</DescriptionItem>
      </DescriptionList>
    </div>
  </Demo>

  <Demo name="lightbox" title="Lightbox" description="Pictures opened over the page one at a time, with arrows, a count, and Escape to close.">
    <div class="stack">
      <ul class="lightbox-thumbs">
        <li v-for="(image, index) in gallery" :key="image.src">
          <button type="button" :aria-label="`Open ${image.alt}`" @click="openPicture(index + 1)"><img :src="image.src" alt="" /></button>
        </li>
      </ul>
      <Lightbox v-model:open="lightboxOpen" v-model="lightboxIndex" :images="gallery" label="Trip photos" />
    </div>
  </Demo>

  <Demo name="offline-banner" title="Offline banner" description="Says so when the connection drops, and confirms when it comes back. Nothing shows while you are online: turn off your connection to see it.">
    <div class="stack">
      <OfflineBanner />
      <p class="hint">Online now, so the banner is hidden.</p>
    </div>
  </Demo>

  <Demo name="status" title="Status" description="A dot and a word for how something is doing, in five tones, with a pulse for something under way.">
    <div class="stack">
      <Status tone="success">Ready</Status>
      <Status tone="info" pulse>Building</Status>
      <Status tone="warning">Queued</Status>
      <Status tone="danger">Failed</Status>
      <Status>Cancelled</Status>
    </div>
  </Demo>
</template>

<style>
.inline-edit-title {
  margin: 0;
  font-size: 1.125rem;
}

.toc-demo {
  display: grid;
  grid-template-columns: minmax(8rem, 12rem) 1fr;
  gap: 1.5rem;
  align-items: start;
}

.toc-article {
  height: 16rem;
  overflow-y: auto;
  padding-right: 0.5rem;
  font-size: 0.875rem;
}

.toc-article h2,
.toc-article h3 {
  margin: 1rem 0 0.5rem;
}

.toc-article h2:first-child {
  margin-top: 0;
}

@media (max-width: 40rem) {
  .toc-demo {
    grid-template-columns: 1fr;
  }
}

.theme-preview {
  display: grid;
  gap: 0.5rem;
  justify-items: start;
  padding: 1rem;
  border: 1px solid var(--er-border);
  border-radius: var(--er-radius-lg);
  background: var(--er-background);
  color: var(--er-foreground);
}

.theme-preview p {
  margin: 0;
  color: var(--er-muted-foreground);
  font-size: 0.875rem;
}
</style>
