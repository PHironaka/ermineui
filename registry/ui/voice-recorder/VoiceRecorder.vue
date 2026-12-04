<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Button } from '../button'
import { formatDuration, frameLevel, recordingType, resamplePeaks, spokenDuration } from './audio'

const props = withDefaults(
  defineProps<{
    /** Accessible name of the recorder. */
    label?: string
    /** Longest recording, in seconds. Recording stops on its own when it is reached. */
    maxDuration?: number
    /** Words on the button that hands the recording over. Empty leaves the button out. */
    saveLabel?: string
    /** How many bars the waveform has. */
    bars?: number
  }>(),
  { label: 'Voice message', maxDuration: 300, saveLabel: 'Use recording', bars: 48 },
)

const emit = defineEmits<{
  /** The reader pressed the save button. */
  save: [recording: Blob, details: { duration: number; type: string }]
  /** The recording was thrown away. */
  delete: []
  /** The microphone could not be opened. */
  error: [error: unknown]
}>()

/** The finished recording, or undefined while there is none. */
const recording = defineModel<Blob | undefined>()

type State = 'idle' | 'requesting' | 'recording' | 'paused' | 'recorded' | 'denied' | 'unsupported'
const state = ref<State>('idle')
const elapsed = ref(0)
const levels = ref<number[]>([])
const url = ref('')
const playing = ref(false)
const position = ref(0)
const audio = ref<HTMLAudioElement | null>(null)
const announcement = ref('')

let stream: MediaStream | undefined
let recorder: MediaRecorder | undefined
let context: AudioContext | undefined
let sampler: ReturnType<typeof setInterval> | undefined
let chunks: Blob[] = []
let lastTick = 0

onMounted(() => {
  if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) state.value = 'unsupported'
  else if (recording.value) state.value = 'recorded'
})

watch(
  recording,
  (blob) => {
    if (url.value) URL.revokeObjectURL(url.value)
    url.value = blob ? URL.createObjectURL(blob) : ''
  },
  { immediate: true },
)

async function start() {
  state.value = 'requesting'
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
  } catch (error) {
    const name = (error as { name?: string })?.name
    state.value = name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : 'unsupported'
    emit('error', error)
    return
  }
  const type = recordingType((candidate) => MediaRecorder.isTypeSupported?.(candidate) ?? false)
  recorder = new MediaRecorder(stream, type ? { mimeType: type } : undefined)
  chunks = []
  recorder.ondataavailable = (event) => {
    if (event.data.size) chunks.push(event.data)
  }
  recorder.onstop = finish
  recorder.start(250)

  levels.value = []
  elapsed.value = 0
  lastTick = performance.now()
  // The level meter is a nicety: where the Web Audio API is missing, the recording still works.
  let analyser: AnalyserNode | undefined
  try {
    context = new AudioContext()
    analyser = context.createAnalyser()
    analyser.fftSize = 1024
    context.createMediaStreamSource(stream).connect(analyser)
  } catch {
    analyser = undefined
  }
  const samples = new Uint8Array(analyser?.fftSize ?? 0)
  sampler = setInterval(() => {
    const now = performance.now()
    if (state.value === 'recording') {
      elapsed.value += (now - lastTick) / 1000
      if (analyser) analyser.getByteTimeDomainData(samples)
      levels.value = [...levels.value, analyser ? frameLevel(samples) : 0.2]
      if (elapsed.value >= props.maxDuration) stop()
    }
    lastTick = now
  }, 100)
  state.value = 'recording'
  announcement.value = 'Recording'
}

function pause() {
  if (recorder?.state !== 'recording') return
  recorder.pause()
  state.value = 'paused'
  announcement.value = `Paused at ${spokenDuration(elapsed.value)}`
}

function resume() {
  if (recorder?.state !== 'paused') return
  recorder.resume()
  lastTick = performance.now()
  state.value = 'recording'
  announcement.value = 'Recording'
}

function stop() {
  if (recorder && recorder.state !== 'inactive') recorder.stop()
  release()
}

function release() {
  clearInterval(sampler)
  stream?.getTracks().forEach((track) => track.stop())
  stream = undefined
  context?.close().catch(() => undefined)
  context = undefined
}

function finish() {
  const type = recorder?.mimeType || chunks[0]?.type || 'audio/webm'
  recording.value = new Blob(chunks, { type })
  chunks = []
  state.value = 'recorded'
  position.value = 0
  announcement.value = `Recorded ${spokenDuration(elapsed.value)}`
}

function discard() {
  audio.value?.pause()
  playing.value = false
  recording.value = undefined
  levels.value = []
  elapsed.value = 0
  state.value = 'idle'
  announcement.value = 'Recording deleted'
  emit('delete')
}

function togglePlay() {
  const element = audio.value
  if (!element) return
  if (playing.value) element.pause()
  else {
    if (position.value >= duration.value - 0.05) element.currentTime = 0
    element.play().catch(() => (playing.value = false))
  }
}

function save() {
  if (recording.value) emit('save', recording.value, { duration: duration.value, type: recording.value.type })
}

function fromFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  recording.value = file
  levels.value = []
  elapsed.value = 0
  state.value = 'recorded'
}

onBeforeUnmount(() => {
  if (recorder && recorder.state !== 'inactive') {
    recorder.onstop = null
    recorder.stop()
  }
  release()
  if (url.value) URL.revokeObjectURL(url.value)
})

// A recorded WebM file often reports no length until it has played through, so the length counted while recording is used.
const duration = computed(() => elapsed.value || (audio.value && Number.isFinite(audio.value.duration) ? audio.value.duration : 0))
const live = computed(() => state.value === 'recording' || state.value === 'paused')
/** While recording, the newest levels scroll in from the right; afterwards, the whole recording is squeezed to fit. */
const shownBars = computed(() => {
  if (live.value) {
    const recent = levels.value.slice(-props.bars)
    return [...Array(props.bars - recent.length).fill(0), ...recent]
  }
  return resamplePeaks(levels.value, props.bars)
})
const played = computed(() => (duration.value ? Math.min(1, position.value / duration.value) : 0))
const remaining = computed(() => props.maxDuration - elapsed.value)
const timeText = computed(() => {
  if (state.value === 'recorded') return `${formatDuration(position.value)} / ${formatDuration(duration.value)}`
  return formatDuration(elapsed.value)
})
</script>

<template>
  <div class="er-voice-recorder" role="group" :aria-label="label" :data-state="state">
    <template v-if="state === 'unsupported' || state === 'denied'">
      <p class="er-voice-recorder-note">
        {{ state === 'denied' ? 'The microphone is blocked for this site. Allow it in the browser’s site settings, or choose a recording.' : 'This browser cannot record here. You can choose a recording instead.' }}
      </p>
      <div class="er-voice-recorder-row">
        <Button v-if="state === 'denied'" variant="outline" @click="start">Try again</Button>
        <label class="er-voice-recorder-file">
          <input type="file" accept="audio/*" capture="user" @change="fromFile" />
          <span>Choose a recording</span>
        </label>
      </div>
    </template>

    <div v-else class="er-voice-recorder-row">
      <Button v-if="state === 'idle' || state === 'requesting'" :loading="state === 'requesting'" class="er-voice-recorder-record" @click="start">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6" fill="currentColor" /></svg>
        Record
      </Button>
      <template v-else-if="live">
        <Button variant="destructive" size="icon" aria-label="Stop recording" @click="stop">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor" /></svg>
        </Button>
        <Button variant="outline" size="icon" :aria-label="state === 'paused' ? 'Resume recording' : 'Pause recording'" @click="state === 'paused' ? resume() : pause()">
          <svg v-if="state === 'paused'" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="5" fill="currentColor" /></svg>
          <svg v-else viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6v12M15 6v12" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" /></svg>
        </Button>
      </template>
      <Button v-else-if="state === 'recorded'" variant="outline" size="icon" :aria-label="playing ? 'Pause' : 'Play recording'" @click="togglePlay">
        <svg v-if="playing" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6v12M15 6v12" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" /></svg>
        <svg v-else viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></svg>
      </Button>

      <svg
        v-if="state !== 'idle' && state !== 'requesting'"
        class="er-voice-recorder-wave"
        :viewBox="`0 0 ${bars * 4} 32`"
        preserveAspectRatio="none"
        aria-hidden="true"
        :data-live="live || undefined"
      >
        <rect
          v-for="(level, index) in shownBars"
          :key="index"
          :x="index * 4 + 0.75"
          :y="16 - Math.max(1, level * 15)"
          width="2.5"
          :height="Math.max(2, level * 30)"
          rx="1.25"
          :data-played="state === 'recorded' && index / bars < played ? '' : undefined"
        />
      </svg>
      <span v-else class="er-voice-recorder-idle">Up to {{ formatDuration(maxDuration) }}</span>

      <span v-if="state !== 'idle' && state !== 'requesting'" class="er-voice-recorder-time" :data-recording="state === 'recording' || undefined">
        <span v-if="state === 'recording'" class="er-voice-recorder-dot" aria-hidden="true" />
        {{ timeText }}
      </span>
    </div>

    <p v-if="live && remaining <= 10" class="er-voice-recorder-note">{{ Math.max(0, Math.ceil(remaining)) }} seconds left</p>

    <div v-if="state === 'recorded'" class="er-voice-recorder-row er-voice-recorder-actions">
      <Button variant="ghost" @click="discard">Delete</Button>
      <Button v-if="saveLabel" @click="save">{{ saveLabel }}</Button>
    </div>

    <audio
      v-if="url"
      ref="audio"
      :src="url"
      preload="metadata"
      @play="playing = true"
      @pause="playing = false"
      @ended="playing = false"
      @timeupdate="position = audio?.currentTime ?? 0"
    />
    <p class="er-voice-recorder-status" role="status">{{ announcement }}</p>
  </div>
</template>

<style>
@layer components {
  .er-voice-recorder {
    position: relative;
    display: grid;
    gap: var(--er-space-3);
    min-width: 0;
  }

  .er-voice-recorder-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--er-space-3);
  }

  .er-voice-recorder-actions {
    justify-content: flex-end;
  }

  .er-voice-recorder .er-button svg {
    width: 1rem;
    height: 1rem;
  }

  .er-voice-recorder .er-voice-recorder-record svg {
    color: var(--er-destructive);
  }

  .er-voice-recorder-wave {
    flex: 1 1 calc(var(--er-space-unit) * 40);
    height: var(--er-space-8);
    min-width: 0;
  }

  .er-voice-recorder-wave rect {
    fill: var(--er-muted-foreground);
  }

  .er-voice-recorder-wave[data-live] rect,
  .er-voice-recorder-wave rect[data-played] {
    fill: var(--er-primary);
  }

  .er-voice-recorder-idle {
    flex: 1;
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
  }

  .er-voice-recorder-time {
    display: inline-flex;
    align-items: center;
    gap: var(--er-space-2);
    min-width: 5ch;
    font-size: 0.875rem;
    font-variant-numeric: tabular-nums;
  }

  .er-voice-recorder-dot {
    width: var(--er-space-2);
    height: var(--er-space-2);
    border-radius: 50%;
    background: var(--er-destructive);
    animation: er-voice-recorder-blink 1.2s steps(2, jump-none) infinite;
  }

  @keyframes er-voice-recorder-blink {
    to {
      opacity: 0.25;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .er-voice-recorder-dot {
      animation: none;
    }
  }

  .er-voice-recorder-note {
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
  }

  .er-voice-recorder-file {
    position: relative;
    display: inline-flex;
    align-items: center;
    height: var(--er-control-md);
    padding: 0 var(--er-space-4);
    border: 1px solid var(--er-input);
    border-radius: var(--er-radius-control);
    font-size: 0.875rem;
    font-weight: var(--er-weight-medium);
    cursor: pointer;
  }

  .er-voice-recorder-file input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    cursor: pointer;
  }

  .er-voice-recorder-file:has(:focus-visible) {
    outline: 2px solid var(--er-ring);
    outline-offset: 2px;
  }

  .er-voice-recorder audio {
    display: none;
  }

  .er-voice-recorder-status {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
}
</style>
