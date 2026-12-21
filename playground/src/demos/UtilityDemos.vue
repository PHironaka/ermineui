<script setup lang="ts">
import { computed, ref } from 'vue'
import { ActivityCalendar, type ActivityDay } from '../../../registry/ui/activity-calendar'
import { BeforeAfter } from '../../../registry/ui/before-after'
import { addDays } from '../../../registry/ui/calendar'
import { ShortcutsDialog, type ShortcutGroup } from '../../../registry/ui/keyboard-shortcuts'
import { GridOverlay } from '../../../registry/ui/grid-overlay'
import { SlotPicker, type SlotDay } from '../../../registry/ui/slot-picker'
import { TransferList } from '../../../registry/ui/transfer-list'
import { Button } from '../../../registry/ui/button'
import { CookieConsent, useConsent } from '../../../registry/ui/cookie-consent'
import { PasswordGate, matchesHash } from '../../../registry/ui/password-gate'
import { RelativeTime } from '../../../registry/ui/relative-time'
import { ShowMore } from '../../../registry/ui/show-more'
import { SitePreview } from '../../../registry/ui/site-preview'
import { Container, Grid, GridItem, Stack } from '../../../registry/ui/layout'
import { Typography } from '../../../registry/ui/typography'
import { ShaderCanvas, shaderHeader, torusKnotScene, type GL } from '../../../registry/ui/shader-canvas'
import { SegmentedControl, SegmentedControlItem } from '../../../registry/ui/segmented-control'
import { Label } from '../../../registry/ui/label'
import { Switch } from '../../../registry/ui/switch'
import Demo from '../Demo.vue'

// Shader canvas: a fragment shader written here, and a 3D scene through `setup`.
const ripples = `${shaderHeader}
void main() {
  vec2 p = centred(gl_FragCoord.xy);
  float d = length(p - pointerCentred());
  float ring = 0.5 + 0.5 * sin(d * 40.0 - u_time * 2.0);
  float fade = exp(-d * 2.5);
  vec3 color = mix(u_background, u_primary, ring * fade * 0.7 + 0.08);
  gl_FragColor = vec4(dither(color), 1.0);
}`
const shaderMotion = ref<'auto' | 'play' | 'pause'>('auto')
const shaderContexts = ref<Record<string, string>>({})
function shaderReady(name: string, gl: GL) {
  shaderContexts.value = { ...shaderContexts.value, [name]: typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext ? 'WebGL 2' : 'WebGL 1' }
}

// Password gate: the password is "ermine", checked against its SHA-256 so it is not in the code.
const gateVerify = matchesHash('00f696866aa96b69456c70bd7583fac04ae60fbb064e9b710c8ada51b9293010')
const gateLog = ref('locked')

// Relative time: moments around when the page was opened.
const opened = Date.now()
const minute = 60_000
const moments = [
  { what: 'Build started', at: opened - 20_000 },
  { what: 'Comment', at: opened - 3 * minute },
  { what: 'Deployed', at: opened - 26 * 60 * minute },
  { what: 'Invoice due', at: opened + 5 * 24 * 60 * minute + minute },
  { what: 'Account opened', at: opened - 400 * 24 * 60 * minute },
]

// Slot picker: a fixed week, so the demo and its tests stay the same.
const slotDays: SlotDay[] = Array.from({ length: 7 }, (_, index) => {
  const date = addDays('2026-11-16', index)
  const weekend = index >= 5
  const times = weekend ? [] : ['09:00', '09:30', '10:00', '11:30', '13:00', '14:30', '15:00', '16:30'].filter((_, slot) => (slot + index) % 3 !== 0)
  return { date, times }
})
const slot = ref<string>()

// Before / after: one scene drawn twice, flat and grey, then with its colour back.
const scene = (sky: [string, string], hill: string, far: string, sun: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs><rect width="600" height="400" fill="url(#s)"/><circle cx="440" cy="130" r="48" fill="${sun}"/><path d="M0 260 Q150 170 300 240 T600 220 V400 H0Z" fill="${far}"/><path d="M0 320 Q200 250 380 310 T600 300 V400 H0Z" fill="${hill}"/></svg>`,
  )}`
const beforeImage = scene(['#9aa0a6', '#c9cbcd'], '#6b6f73', '#8a8e92', '#d9dadb')
const afterImage = scene(['#3b82f6', '#fbbf24'], '#15803d', '#4d7c0f', '#fde68a')
const comparePosition = ref(50)

// Site preview: two blocks from this playground drawn live (its ?embed= pages work offline), and one screenshot.
const previewsInteractive = ref(false)
const previewScreenshot = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 2200"><rect width="1440" height="2200" fill="#f3efe7"/><rect x="80" y="56" width="140" height="20" rx="4" fill="#1c1917"/><rect x="1040" y="56" width="320" height="20" rx="4" fill="#a8a29e"/><text x="80" y="420" font-family="Georgia, serif" font-size="150" fill="#1c1917">Quiet rooms,</text><text x="80" y="580" font-family="Georgia, serif" font-size="150" fill="#1c1917">long tables.</text><rect x="80" y="680" width="1280" height="900" fill="#b45309"/><rect x="80" y="1660" width="600" height="400" fill="#d6d3d1"/><rect x="760" y="1660" width="600" height="400" fill="#d6d3d1"/></svg>`,
)}`

// Layout: the grid drawn in a frame of a chosen width, since items change span by the grid's width, not the screen's.
const layoutWidth = ref<'phone' | 'tablet' | 'wide'>('wide')
const layoutFrame = { phone: '24rem', tablet: '60rem', wide: '100%' }
const indexSites = [
  { name: 'Quiet rooms', kind: 'Interior studio' },
  { name: 'Long tables', kind: 'Restaurant' },
  { name: 'Field notes', kind: 'Journal' },
  { name: 'North light', kind: 'Photographer' },
  { name: 'Common ground', kind: 'Architecture' },
  { name: 'Slow press', kind: 'Publisher' },
]

// Transfer list
const columnChoices = [
  { value: 'name', label: 'Name' },
  { value: 'status', label: 'Status' },
  { value: 'branch', label: 'Branch' },
  { value: 'commit', label: 'Commit' },
  { value: 'author', label: 'Author' },
  { value: 'duration', label: 'Duration' },
  { value: 'region', label: 'Region' },
  { value: 'created', label: 'Created' },
  { value: 'id', label: 'Deployment ID', disabled: true },
]
const shownColumns = ref(['name', 'status', 'created'])

// Keyboard shortcuts
const shortcutsOpen = ref(false)
const shortcutGroups: ShortcutGroup[] = [
  {
    title: 'General',
    shortcuts: [
      { label: 'Open the command palette', keys: ['Mod', 'K'] },
      { label: 'Show keyboard shortcuts', keys: ['?'] },
      { label: 'Show or hide the layout grid', keys: ['Mod', 'G'] },
      { label: 'Close a dialog or panel', keys: ['Escape'] },
    ],
  },
  {
    title: 'Deployments',
    shortcuts: [
      { label: 'Deploy the current branch', keys: ['Mod', 'Shift', 'D'] },
      { label: 'Next deployment', keys: ['ArrowDown'] },
      { label: 'Previous deployment', keys: ['ArrowUp'] },
      { label: 'Open logs', keys: ['Alt', 'L'] },
    ],
  },
]

// Grid overlay: ⌘G or Ctrl+G anywhere on the page, or the switch.
const gridShown = ref(false)
const gridColumns = ref('12')
const gridBaseline = ref(false)

// Show more
const showMoreOpen = ref(false)

// Cookie consent: shown in place, under its own key, so it does not cover the playground.
const consent = useConsent({ storageKey: 'ermine-playground-consent' })
const consentSummary = computed(() => {
  const record = consent.record.value
  if (!record) return 'not asked yet'
  return Object.entries(record.choices)
    .map(([id, on]) => `${id} ${on ? 'on' : 'off'}`)
    .join(' · ')
})

// Activity calendar: a made-up year of commits, the same on every visit, ending on a fixed day.
const activity: Record<string, number> = {}
let seed = 7
const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
for (let day = 0; day < 371; day++) {
  const date = new Date(Date.UTC(2026, 10, 14) - day * 86_400_000)
  const weekend = date.getUTCDay() === 0 || date.getUTCDay() === 6
  const roll = random()
  if (roll > (weekend ? 0.8 : 0.3)) activity[date.toISOString().slice(0, 10)] = Math.ceil(random() * (weekend ? 3 : 12))
}
const pickedDay = ref('none')
function pickDay(day: ActivityDay) {
  pickedDay.value = `${day.date}: ${day.count}`
}
</script>

<template>
  <Demo name="shader-canvas" title="Shader canvas" description="WebGL with no library. On the left, a fragment shader written in the demo, rippling out from the pointer; on the right, a lit 3D torus knot drawn through setup. Both take the theme's colours, rest off screen, and hold still for readers who ask for less motion unless Play is chosen." wide>
    <div class="stack" style="max-width: 60rem">
      <SegmentedControl v-model="shaderMotion" label="Motion" size="sm">
        <SegmentedControlItem value="auto">Auto</SegmentedControlItem>
        <SegmentedControlItem value="play">Play</SegmentedControlItem>
        <SegmentedControlItem value="pause">Pause</SegmentedControlItem>
      </SegmentedControl>
      <div class="shader-demo-grid">
        <ShaderCanvas :fragment="ripples" :motion="shaderMotion" label="Rings rippling out from the pointer" @ready="shaderReady('ripples', $event)" />
        <ShaderCanvas :setup="torusKnotScene" :motion="shaderMotion" label="A torus knot turning slowly" @ready="shaderReady('knot', $event)" />
      </div>
      <p class="readout">ripples: {{ shaderContexts.ripples ?? 'not ready' }} · knot: {{ shaderContexts.knot ?? 'not ready' }}</p>
    </div>
  </Demo>

  <Demo name="relative-time" title="Relative time" description="&quot;3 minutes ago&quot; or &quot;in 5 days&quot;, kept up to date on its own, with the full date on hover and in the markup. Long ago, it can show the date itself.">
    <ul class="relative-list">
      <li v-for="moment in moments" :key="moment.what">
        <span>{{ moment.what }}</span>
        <RelativeTime :datetime="moment.at" :absolute-after="moment.what === 'Account opened' ? 365 : undefined" :date-style="{ dateStyle: 'medium' }" />
      </li>
      <li><span>Short style</span><RelativeTime :datetime="moments[1]!.at" format="short" /></li>
    </ul>
  </Demo>
  <Demo name="show-more" title="Show more" description="Long text cut to a few lines, or anything cut to a height and faded, with a button for the rest. When everything already fits, there is no button.">
    <div class="stack">
      <ShowMore v-model:open="showMoreOpen" :lines="2">
        Each bowl is thrown on the wheel from a single piece of stoneware clay, trimmed when leather-hard, and left to dry slowly for a week before
        its first firing. The glaze is mixed in the studio from ash, feldspar and a little iron, so the colour shifts from honey to deep amber
        wherever it pools. No two come out of the kiln quite alike, which is the point.
      </ShowMore>
      <p class="readout">open: {{ showMoreOpen }}</p>
      <ShowMore max-height="5rem" more-label="Show all ingredients" less-label="Show fewer">
        <ul class="ingredients">
          <li v-for="item in ['Stoneware clay', 'Wood ash', 'Potash feldspar', 'Silica', 'Kaolin', 'Red iron oxide', 'Whiting']" :key="item">{{ item }}</li>
        </ul>
      </ShowMore>
      <ShowMore :lines="3"><span class="short-text">Short enough to fit.</span></ShowMore>
    </div>
  </Demo>
  <Demo name="cookie-consent" title="Cookie consent" description="Asks once, with refusing as easy as agreeing, and a choice per kind of cookie. Usually a strip along the bottom of the window; shown in place here.">
    <div class="stack">
      <CookieConsent storage-key="ermine-playground-consent" position="inline" />
      <div class="row">
        <Button variant="outline" size="sm" @click="consent.openPreferences()">Cookie settings</Button>
        <Button variant="ghost" size="sm" @click="consent.reset()">Ask again</Button>
      </div>
      <p class="readout">{{ consentSummary }}</p>
    </div>
  </Demo>
  <Demo name="password-gate" title="Password gate" description="Asks for a password before showing what it wraps, which stays out of the page until then. Usually fills the window; shown in a box here. The password is &quot;ermine&quot;, and it lasts until the tab closes.">
    <div class="stack">
      <div class="password-gate-frame">
        <PasswordGate
          :verify="gateVerify"
          layout="inline"
          storage-key="ermine-playground-gate"
          title="Studio notes"
          description="These notes are for the team. Enter the password to read them."
          title-as="h3"
          @unlock="gateLog = 'unlocked'"
          @fail="(n) => (gateLog = `wrong password × ${n}`)"
        >
          <template #default="{ lock }">
            <div class="stack password-gate-page">
              <Typography as="h3" variant="h4">Studio notes</Typography>
              <p>Kiln firing moved to Thursday. Glaze tests are on the second shelf.</p>
              <div class="row"><Button variant="outline" size="sm" @click="lock(); gateLog = 'locked'">Lock again</Button></div>
            </div>
          </template>
          <template #footer>No password? Ask in the studio channel.</template>
        </PasswordGate>
      </div>
      <p class="readout">{{ gateLog }}</p>
    </div>
  </Demo>
  <Demo name="activity-calendar" title="Activity calendar" description="A year of days, each shaded by how much happened. The arrow keys move a day or a week at a time and read each one out; Enter picks it." wide>
    <ActivityCalendar :values="activity" label="Commits in the year to 14 November 2026" end="2026-11-14" :format="(n) => `${n} ${n === 1 ? 'commit' : 'commits'}`" @select="pickDay">
      <template #summary="{ total }">{{ total }} commits in the last year</template>
    </ActivityCalendar>
    <p class="readout">picked: {{ pickedDay }}</p>
  </Demo>

  <Demo name="slot-picker" title="Slot picker" description="A day from the strip, then a free time on it. Full days are crossed out and skipped. Native radio buttons: arrow keys move, and the slot is sent with a form.">
    <div class="stack" style="max-width: 32rem">
      <SlotPicker v-model="slot" :days="slotDays" name="slot" label="Book a demo" time-zone-note="Times are in New York time (EST)." />
      <p class="readout">slot: {{ slot ?? 'none' }}</p>
    </div>
  </Demo>

  <Demo name="before-after" title="Before / after" description="Two pictures of the same thing, with a divider to drag, or move with the arrow keys, Home and End.">
    <div class="stack">
      <BeforeAfter v-model="comparePosition" :before="beforeImage" :after="afterImage" before-alt="A valley at dusk in flat greys" after-alt="The same valley with its colour restored: blue sky, gold horizon, green hills" />
      <p class="readout">divider: {{ comparePosition }}%</p>
    </div>
  </Demo>

  <Demo name="transfer-list" title="Transfer list" description="Tick items on one side and move them to the other, or move everything at once. Each side can be filtered; a disabled item stays put.">
    <div class="stack" style="max-width: 40rem">
      <TransferList v-model="shownColumns" :items="columnChoices" source-label="Hidden columns" target-label="Shown columns" name="columns" filter />
      <p class="readout">shown: {{ shownColumns.join(', ') || 'none' }}</p>
    </div>
  </Demo>

  <Demo name="keyboard-shortcuts" title="Keyboard shortcuts" description="Every shortcut in one dialog, with keys written for the reader's system. Press ? anywhere outside a text field, or the button.">
    <div class="stack" style="justify-items: start">
      <Button variant="outline" @click="shortcutsOpen = true">Keyboard shortcuts</Button>
      <ShortcutsDialog v-model:open="shortcutsOpen" :groups="shortcutGroups" />
    </div>
  </Demo>

  <Demo name="grid-overlay" also="hotkey" title="Grid overlay" description="Press ⌘G on a Mac or Ctrl+G elsewhere, anywhere on the page, to lay column guides over everything and check what lines up. Press it again to hide them. The key command comes from useHotkey, which any component can use.">
    <div class="stack">
      <div class="row-between">
        <Label for="grid-shown">Show the layout grid</Label>
        <Switch id="grid-shown" v-model="gridShown" />
      </div>
      <SegmentedControl v-model="gridColumns" label="Columns" size="sm">
        <SegmentedControlItem value="4">4 columns</SegmentedControlItem>
        <SegmentedControlItem value="8">8 columns</SegmentedControlItem>
        <SegmentedControlItem value="12">12 columns</SegmentedControlItem>
      </SegmentedControl>
      <div class="row-between">
        <Label for="grid-baseline">Baseline rows every 8px</Label>
        <Switch id="grid-baseline" v-model="gridBaseline" />
      </div>
      <p class="readout">grid: {{ gridShown ? 'shown' : 'hidden' }}</p>
      <GridOverlay v-model:open="gridShown" :columns="Number(gridColumns)" :baseline="gridBaseline ? 8 : 0" />
    </div>
  </Demo>

  <Demo name="site-preview" title="Site preview" description="A page as a gallery thumbnail: drawn live at 1440×900, then scaled down and cropped to 16:10 from the top, the way showcase sites crop their screenshots. Or a screenshot cropped the same way. Live pages ignore clicks until asked." wide>
    <div class="stack">
      <div class="row-between">
        <Label for="previews-interactive">Let the live pages take clicks and scrolling</Label>
        <Switch id="previews-interactive" v-model="previewsInteractive" />
      </div>
      <div class="preview-grid">
        <figure>
          <SitePreview src="?embed=hero" title="Hero block, live" :interactive="previewsInteractive" />
          <figcaption><span>Hero</span><span>1440×900 · top</span></figcaption>
        </figure>
        <figure>
          <SitePreview src="?embed=pricing-page" title="Pricing page block, live" :interactive="previewsInteractive" :viewport-height="1200" anchor="center" />
          <figcaption><span>Pricing page</span><span>1440×1200 · centre</span></figcaption>
        </figure>
        <figure>
          <SitePreview :image="previewScreenshot" title="Screenshot of a studio site: a serif headline over a rust-coloured picture" />
          <figcaption><span>Screenshot</span><span>1440×2200 · top</span></figcaption>
        </figure>
        <figure>
          <SitePreview :image="previewScreenshot" title="The same screenshot, cropped from the middle" anchor="center" />
          <figcaption><span>Same, centred</span><span>1440×2200 · centre</span></figcaption>
        </figure>
      </div>
    </div>
  </Demo>
  <Demo name="layout" title="Layout" description="A centred container, a 12-column grid with a fluid gutter, and stacks, all spaced from the --er-space-* scale. Items change span by the grid's own width, so the same grid works in a sidebar or across a page: pick a width." wide>
    <Stack :gap="6" class="layout-demo">
      <SegmentedControl v-model="layoutWidth" label="Grid width" size="sm">
        <SegmentedControlItem value="phone">Phone</SegmentedControlItem>
        <SegmentedControlItem value="tablet">Tablet</SegmentedControlItem>
        <SegmentedControlItem value="wide">Wide</SegmentedControlItem>
      </SegmentedControl>
      <div class="layout-frame" :style="{ maxWidth: layoutFrame[layoutWidth] }">
        <Stack :gap="8" class="layout-frame-inner">
          <Grid aria-hidden="true">
            <GridItem v-for="column in 12" :key="column" class="layout-column">{{ column }}</GridItem>
          </Grid>
          <Grid :row-gap="4" class="layout-spans">
            <GridItem :span="{ md: 8 }" class="layout-cell" data-cell="main">Main · 12 → 8</GridItem>
            <GridItem :span="{ md: 4 }" class="layout-cell" data-cell="aside">Aside · 12 → 4</GridItem>
            <GridItem v-for="card in 4" :key="card" :span="{ base: 6, lg: 3 }" class="layout-cell" :data-cell="`card-${card}`">Card · 6 → 3</GridItem>
            <GridItem :span="{ md: 6 }" :start="{ md: 4 }" class="layout-cell" data-cell="offset">6, from column 4</GridItem>
          </Grid>
        </Stack>
      </div>
      <Container size="lg" class="layout-index-wrap">
        <Stack :gap="2">
          <Typography variant="overline">Index</Typography>
          <Typography variant="h3" as="h3">Sites of the week</Typography>
        </Stack>
        <Grid min-item-width="15rem" :row-gap="8" as="ul" class="layout-index">
          <li v-for="site in indexSites" :key="site.name">
            <Stack as="figure" :gap="2">
              <SitePreview :image="previewScreenshot" :title="`${site.name}, ${site.kind}`" />
              <Stack as="figcaption" direction="row" justify="between" :gap="2">
                <Typography variant="small" as="span">{{ site.name }}</Typography>
                <Typography variant="caption" as="span">{{ site.kind }}</Typography>
              </Stack>
            </Stack>
          </li>
        </Grid>
      </Container>
    </Stack>
  </Demo>
</template>

<style>
.layout-demo {
  width: 100%;
}

.layout-frame {
  width: 100%;
  border: 1px dashed var(--er-border);
  border-radius: var(--er-radius-lg);
  transition: max-width var(--er-duration) var(--er-ease);
}

.layout-frame-inner {
  padding: var(--er-space-4);
}

.layout-index-wrap {
  display: grid;
  gap: var(--er-space-6);
}

.layout-column {
  padding-block: var(--er-space-2);
  border-radius: var(--er-radius-sm);
  background: color-mix(in oklch, var(--er-chart-1) 14%, transparent);
  color: var(--er-muted-foreground);
  font-size: 0.6875rem;
  text-align: center;
}

.layout-cell {
  padding: var(--er-space-4);
  border: 1px solid var(--er-border);
  border-radius: var(--er-radius-md);
  background: var(--er-muted);
  font-size: 0.8125rem;
}

.layout-index {
  margin: 0;
  padding: 0;
  list-style: none;
}

.layout-index figure {
  margin: 0;
}
.preview-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 18rem), 1fr));
  gap: 1.5rem 1.25rem;
}

.preview-grid figure {
  margin: 0;
}

.preview-grid figcaption {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
  padding-top: 0.5rem;
  font-size: 0.8125rem;
}

.preview-grid figcaption span + span {
  color: var(--er-muted-foreground);
}

.relative-list {
  display: grid;
  gap: 0.375rem;
  margin: 0;
  padding: 0;
  font-size: 0.875rem;
  list-style: none;
}

.relative-list li {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
}

.relative-list time {
  color: var(--er-muted-foreground);
}

.ingredients {
  margin: 0;
  padding-left: 1.25rem;
  font-size: 0.875rem;
}

.password-gate-frame {
  min-height: 26rem;
  display: grid;
  border: 1px dashed var(--er-border);
  border-radius: var(--er-radius-lg);
}

.password-gate-page {
  padding: var(--er-space-6);
}
</style>
