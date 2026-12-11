<script setup lang="ts">
import { ref } from 'vue'
import { Button } from '../../../registry/ui/button'
import { IntroSequence, type IntroImage } from '../../../registry/ui/intro-sequence'
import { Label } from '../../../registry/ui/label'
import { ScatterText } from '../../../registry/ui/scatter-text'
import { SegmentedControl, SegmentedControlItem } from '../../../registry/ui/segmented-control'
import { Slider } from '../../../registry/ui/slider'
import { Switch } from '../../../registry/ui/switch'
import Demo from '../Demo.vue'

// Stand-in photographs drawn as SVG: soft colour fields with a shape or two, so the demo needs no image files and no network.
const photo = (from: string, to: string, shape: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="300" height="400" fill="url(#g)"/>${shape}</svg>`,
  )}`
const introImages: IntroImage[] = [
  photo('#d9cbb4', '#8c6f4e', '<circle cx="150" cy="170" r="70" fill="#f4ece0" opacity=".8"/>'),
  photo('#1f2a3a', '#4b6a8f', '<rect x="60" y="90" width="180" height="220" fill="#c9d6e6" opacity=".35"/>'),
  photo('#e6b8a2', '#b5543c', '<path d="M0 300 Q150 200 300 300 V400 H0Z" fill="#5b2a1e" opacity=".6"/>'),
  photo('#cfd8c4', '#5f7a55', '<circle cx="210" cy="120" r="40" fill="#f6f3e8"/><rect x="0" y="280" width="300" height="120" fill="#2f3d2b" opacity=".5"/>'),
  photo('#f0e6d8', '#c9b79c', '<rect x="95" y="60" width="110" height="280" rx="55" fill="#1c1c1c" opacity=".85"/>'),
  photo('#2b2b2e', '#0b0b0c', '<circle cx="150" cy="200" r="110" fill="none" stroke="#f5a524" stroke-width="10"/>'),
].map((src) => ({ src }))

const introLayout = ref<'stack' | 'scatter'>('stack')
const introEnding = ref<'row' | 'single' | 'fill'>('row')
const introRun = ref(1)
const introDone = ref(0)

// Scatter text
const scattered = ref(false)
const fade = ref(false)
const scatterMode = ref<'play' | 'drag'>('play')
const scatterPattern = ref<'random' | 'split'>('random')
const scatterProgress = ref(0)
const scatterDone = ref('nothing yet')
const headline = ref<InstanceType<typeof ScatterText> | null>(null)
</script>

<template>
  <Demo name="intro-sequence" also="scatter-text" title="Intro sequence" description="An opening for a portfolio: pictures flash in one after another, then come to rest as the top of the page: lined up in a row across the middle, down to the last one alone with the name either side of it (Single), or with the last filling the frame (Full). The name, made with Scatter text, is split: its two words show up at the left and right edges for the last two seconds, then slide in once the pictures have settled. Here it plays inside the box; on a site it covers the screen. Click, or press any key, to skip to the end. Readers who ask for less motion see the row and the name straight away." wide>
    <div class="stack" style="max-width: none">
      <div class="row">
        <SegmentedControl v-model="introLayout" label="Layout" size="sm">
          <SegmentedControlItem value="stack">Stack</SegmentedControlItem>
          <SegmentedControlItem value="scatter">Scatter</SegmentedControlItem>
        </SegmentedControl>
        <SegmentedControl v-model="introEnding" label="Ending" size="sm">
          <SegmentedControlItem value="row">Row</SegmentedControlItem>
          <SegmentedControlItem value="single">Single</SegmentedControlItem>
          <SegmentedControlItem value="fill">Full</SegmentedControlItem>
        </SegmentedControl>
        <Button size="sm" variant="outline" @click="introRun++">Play again</Button>
      </div>
      <div class="intro-demo">
        <IntroSequence :key="`${introRun}-${introLayout}-${introEnding}`" :images="introImages" :layout="introLayout" :finale="introEnding" exit="none" :interval="420" :hold="700" :class="{ 'intro-demo-single': introEnding === 'single' }" contained @done="introDone++">
          <!-- The two words show up at the frame's left and right edges for the last two seconds, then slide in once the pictures have settled. -->
          <template #default="{ phase, remaining }">
            <ScatterText text="Mara Okafor" class="intro-demo-name" :data-hidden="remaining > 2000 ? '' : undefined" pattern="split" bounds="parent" appear="none" :scattered="phase !== 'rest'" :duration="900" :stagger="0" />
          </template>
        </IntroSequence>
      </div>
      <p class="readout">played {{ introRun }} · done {{ introDone }}</p>
    </div>
  </Demo>

  <Demo name="scatter-text" title="Scatter text" description="Letters fly in from all over the page and land in place. Split breaks the line in two instead and brings each half in whole from the left and right edges. Scatter blows them back out, with Fade they disperse into nothing, and Drag ties the scatter to a slider, as you would to scroll progress. A screen reader reads the text whole." wide>
    <div class="stack" style="max-width: none; justify-items: center">
      <ScatterText ref="headline" as="p" text="Quiet things, made well" class="scatter-demo-headline" :pattern="scatterPattern" :scattered="scattered" :fade="fade" :progress="scatterMode === 'drag' ? scatterProgress / 100 : undefined" @done="(state) => (scatterDone = state)" />
      <div class="row" style="justify-content: center">
        <SegmentedControl v-model="scatterMode" label="Mode" size="sm">
          <SegmentedControlItem value="play">Play</SegmentedControlItem>
          <SegmentedControlItem value="drag">Drag</SegmentedControlItem>
        </SegmentedControl>
        <SegmentedControl v-model="scatterPattern" label="Pattern" size="sm">
          <SegmentedControlItem value="random">Random</SegmentedControlItem>
          <SegmentedControlItem value="split">Split</SegmentedControlItem>
        </SegmentedControl>
        <template v-if="scatterMode === 'play'">
          <Button size="sm" @click="scattered = !scattered">{{ scattered ? 'Gather' : 'Scatter' }}</Button>
          <Button size="sm" variant="outline" :disabled="scattered" @click="headline?.replay()">Replay</Button>
        </template>
        <Slider v-else v-model="scatterProgress" aria-label="Scatter" style="width: 12rem" />
        <div class="row" style="gap: 0.5rem">
          <Switch id="scatter-fade" v-model="fade" />
          <Label for="scatter-fade">Fade</Label>
        </div>
      </div>
      <p class="readout">{{ scatterDone }}</p>
    </div>
  </Demo>
</template>

<style>
.intro-demo {
  position: relative;
  display: grid;
  place-items: center;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  border: 1px solid var(--er-border);
  border-radius: var(--er-radius-lg, 0.75rem);
}

.intro-demo-name {
  margin: 0;
  font-family: var(--er-font-display);
  font-size: clamp(2rem, 6vw, 4rem);
  font-weight: var(--er-weight-display);
  letter-spacing: -0.03em;
  line-height: 1;
}

/* White, inverted against whatever is under it, so the name reads on the page and on light and dark pictures alike.
   The blend goes on the intro's text layer: that layer is a stacking context, so a blend set inside it would only mix with itself. */
.intro-demo .er-intro-content {
  color: #fff;
  mix-blend-mode: difference;
}

/* The name waits, unseen, until two seconds are left, then fades in at the edges. */
.intro-demo .intro-demo-name {
  transition: opacity 600ms ease;
}

.intro-demo .intro-demo-name[data-hidden] {
  opacity: 0;
}

/* Single: smaller pictures, and the name stops either side of the one left, instead of meeting over it.
   Two equal columns keep the gap centred on the picture whatever the words' lengths. */
.intro-demo-single {
  --er-intro-width: min(20vw, 11rem);
}

.intro-demo-single .intro-demo-name > [aria-hidden] {
  display: grid;
  grid-template-columns: 1fr 1fr;
  column-gap: calc(var(--er-intro-width) + var(--er-space-4));
}

.intro-demo-single .intro-demo-name .er-scatter-text-word:first-child {
  justify-self: end;
}

.scatter-demo-headline {
  margin: 2rem 0;
  font-family: var(--er-font-display);
  font-size: clamp(2rem, 6vw, 4.5rem);
  font-weight: var(--er-weight-display);
  letter-spacing: -0.03em;
  line-height: 1.05;
  text-align: center;
}
</style>
