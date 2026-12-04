<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useId } from 'vue'
import { Button } from '../button'
import { Input } from '../input'
import { defaultFormats, type ScanResult } from './codes'

// BarcodeDetector is not in TypeScript's DOM types yet.
interface DetectedBarcode {
  rawValue: string
  format: string
}
interface BarcodeDetectorLike {
  detect(source: CanvasImageSource | ImageBitmap | Blob): Promise<DetectedBarcode[]>
}
interface BarcodeDetectorClass {
  new (options?: { formats?: string[] }): BarcodeDetectorLike
  getSupportedFormats?: () => Promise<string[]>
}

const props = withDefaults(
  defineProps<{
    /** Kinds of code to look for, by their BarcodeDetector names. */
    formats?: string[]
    /** Accessible name of the scanner. */
    label?: string
    /** Open the camera as soon as the scanner appears. Off, the reader presses a button first, which is when the browser asks for permission. */
    autoStart?: boolean
    /** Keep scanning after a code is found, for scanning several items in a row. The same code is not reported twice in a row. */
    continuous?: boolean
    /** Offer a field to type the code instead. Shown on its own where there is no camera or no detector. */
    manualEntry?: boolean
    /** Checks a typed code: return a message to show, or nothing when it is fine. */
    validate?: (value: string) => string | undefined
    /** Label of the typed-code field. */
    manualLabel?: string
  }>(),
  { formats: () => defaultFormats, label: 'Scan a code', manualEntry: true, manualLabel: 'Or type the code' },
)

const emit = defineEmits<{
  /** A code was read by the camera, from a photo, or typed in. */
  detect: [result: ScanResult & { source: 'camera' | 'photo' | 'typed' }]
  /** The camera could not be opened. */
  error: [error: unknown]
}>()

/** The last code found. */
const value = defineModel<string>()

type State = 'idle' | 'starting' | 'scanning' | 'found' | 'denied' | 'no-camera' | 'unsupported'
const state = ref<State>('idle')
const video = ref<HTMLVideoElement | null>(null)
const id = useId()
const typed = ref('')
const typedError = ref('')
const message = ref('')
const torch = ref(false)
const torchAvailable = ref(false)

let stream: MediaStream | undefined
let detector: BarcodeDetectorLike | undefined
let frame = 0
let lastValue = ''
let lastScan = 0

const Detector = () => (globalThis as { BarcodeDetector?: BarcodeDetectorClass }).BarcodeDetector
const hasCamera = () => typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia
const supported = ref(true)
onMounted(() => {
  supported.value = !!Detector() && hasCamera()
  if (!supported.value) state.value = 'unsupported'
  else if (props.autoStart) start()
})

async function makeDetector() {
  const Class = Detector()!
  const available = (await Class.getSupportedFormats?.().catch(() => undefined)) ?? props.formats
  const formats = props.formats.filter((format) => available.includes(format))
  return new Class(formats.length ? { formats } : undefined)
}

async function start() {
  if (state.value === 'starting' || state.value === 'scanning') return
  state.value = 'starting'
  message.value = ''
  try {
    detector ??= await makeDetector()
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
    const track = stream.getVideoTracks()[0]
    torchAvailable.value = !!(track?.getCapabilities?.() as { torch?: boolean } | undefined)?.torch
    if (!video.value) return stop()
    video.value.srcObject = stream
    await video.value.play().catch(() => undefined)
    state.value = 'scanning'
    lastValue = ''
    frame = requestAnimationFrame(scan)
  } catch (error) {
    stop()
    const name = (error as { name?: string })?.name
    state.value = name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : 'no-camera'
    emit('error', error)
  }
}

function stop() {
  cancelAnimationFrame(frame)
  stream?.getTracks().forEach((track) => track.stop())
  stream = undefined
  torch.value = false
  if (video.value) video.value.srcObject = null
  if (state.value === 'scanning' || state.value === 'starting') state.value = 'idle'
}

// Looks a few times a second: often enough to feel instant, rarely enough to spare a phone's battery.
async function scan(time: number) {
  if (state.value !== 'scanning' || !video.value || !detector) return
  if (time - lastScan > 150 && video.value.readyState >= 2) {
    lastScan = time
    try {
      const [code] = await detector.detect(video.value)
      if (code && state.value === 'scanning' && code.rawValue !== lastValue) {
        lastValue = code.rawValue
        found({ value: code.rawValue, format: code.format }, 'camera')
        if (!props.continuous) return
      }
    } catch {
      // A frame that cannot be read yet (the video is still starting) is skipped.
    }
  }
  frame = requestAnimationFrame(scan)
}

function found(result: ScanResult, source: 'camera' | 'photo' | 'typed') {
  value.value = result.value
  message.value = `Found ${result.value}`
  emit('detect', { ...result, source })
  if (!props.continuous || source !== 'camera') {
    stop()
    state.value = 'found'
  }
  if (source === 'camera') navigator.vibrate?.(30)
}

async function fromPhoto(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  try {
    detector ??= await makeDetector()
    const bitmap = await createImageBitmap(file)
    const [code] = await detector.detect(bitmap)
    bitmap.close()
    if (code) found({ value: code.rawValue, format: code.format }, 'photo')
    else message.value = 'No code found in that photo. Try one closer up, in good light.'
  } catch {
    message.value = 'That photo could not be read.'
  }
}

function submitTyped() {
  const text = typed.value.trim()
  typedError.value = !text ? 'Enter a code.' : (props.validate?.(text) ?? '')
  if (typedError.value) return
  found({ value: text, format: 'typed' }, 'typed')
  typed.value = ''
}

async function toggleTorch() {
  const track = stream?.getVideoTracks()[0]
  if (!track) return
  const next = !torch.value
  try {
    await track.applyConstraints({ advanced: [{ torch: next } as MediaTrackConstraintSet] })
    torch.value = next
  } catch {
    torchAvailable.value = false
  }
}

function again() {
  state.value = 'idle'
  message.value = ''
  start()
}

onBeforeUnmount(stop)

const live = computed(() => state.value === 'scanning' || state.value === 'starting')
const hint = computed(
  () =>
    ({
      idle: 'The camera stays off until you start it.',
      starting: 'Opening the camera…',
      scanning: 'Point the camera at a code. It is read as soon as it is in view.',
      found: '',
      denied: 'The camera is blocked for this site. Allow it in the browser’s site settings, or type the code.',
      'no-camera': 'No camera could be opened. Type the code instead.',
      unsupported: 'This browser cannot read codes with the camera. Type the code instead.',
    })[state.value],
)

defineExpose({ start, stop })
</script>

<template>
  <div class="er-barcode-scanner" role="group" :aria-label="label" :data-state="state">
    <div v-if="supported" class="er-barcode-scanner-stage">
      <video ref="video" class="er-barcode-scanner-video" muted playsinline aria-hidden="true" :hidden="!live" />
      <div v-if="live" class="er-barcode-scanner-frame" aria-hidden="true" />
      <div v-if="!live" class="er-barcode-scanner-placeholder">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 8v8M10 8v8M13 8v8M17 8v8" />
        </svg>
        <p v-if="state === 'found' && value" class="er-barcode-scanner-value">{{ value }}</p>
      </div>
      <div class="er-barcode-scanner-controls">
        <Button v-if="state === 'idle' || state === 'denied' || state === 'no-camera'" @click="start">Start camera</Button>
        <Button v-else-if="state === 'found'" @click="again">Scan another</Button>
        <template v-else>
          <Button variant="secondary" @click="stop">Stop camera</Button>
          <Button v-if="torchAvailable" variant="secondary" :aria-pressed="torch" @click="toggleTorch">Torch</Button>
        </template>
        <label class="er-barcode-scanner-photo">
          <input type="file" accept="image/*" class="er-barcode-scanner-file" @change="fromPhoto" />
          <span>Scan a photo</span>
        </label>
      </div>
    </div>

    <p class="er-barcode-scanner-hint" role="status">{{ message || hint }}</p>

    <form v-if="manualEntry || !supported" class="er-barcode-scanner-manual" novalidate @submit.prevent="submitTyped">
      <label :for="`${id}-typed`" class="er-barcode-scanner-manual-label">{{ manualLabel }}</label>
      <div class="er-barcode-scanner-manual-row">
        <Input
          :id="`${id}-typed`"
          v-model="typed"
          autocomplete="off"
          spellcheck="false"
          :aria-invalid="typedError ? 'true' : undefined"
          :aria-describedby="typedError ? `${id}-error` : undefined"
        />
        <Button type="submit" variant="outline">Use code</Button>
      </div>
      <p v-if="typedError" :id="`${id}-error`" class="er-barcode-scanner-error">{{ typedError }}</p>
    </form>
  </div>
</template>

<style>
@layer components {
  .er-barcode-scanner {
    display: grid;
    gap: var(--er-space-3);
    min-width: 0;
  }

  .er-barcode-scanner-stage {
    position: relative;
    display: grid;
    overflow: hidden;
    aspect-ratio: 4 / 3;
    border-radius: var(--er-radius-lg);
    background: var(--er-muted);
  }

  .er-barcode-scanner-video,
  .er-barcode-scanner-placeholder,
  .er-barcode-scanner-frame {
    grid-area: 1 / 1;
  }

  .er-barcode-scanner-video {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .er-barcode-scanner-video[hidden] {
    display: none;
  }

  .er-barcode-scanner-frame {
    place-self: center;
    width: 70%;
    aspect-ratio: 1.6;
    border: 2px solid oklch(1 0 0 / 85%);
    border-radius: var(--er-radius-md);
    box-shadow: 0 0 0 100vmax color-mix(in oklch, var(--er-scrim) 35%, transparent);
  }

  .er-barcode-scanner-placeholder {
    display: grid;
    place-content: center;
    justify-items: center;
    gap: var(--er-space-2);
    padding-bottom: var(--er-space-12);
    color: var(--er-muted-foreground);
  }

  .er-barcode-scanner-placeholder svg {
    width: var(--er-space-12);
    height: var(--er-space-12);
  }

  .er-barcode-scanner-value {
    margin: 0;
    color: var(--er-foreground);
    font-family: var(--er-font-mono);
    font-size: 1rem;
    word-break: break-all;
  }

  .er-barcode-scanner-controls {
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: var(--er-space-2);
    padding: var(--er-space-3);
  }

  .er-barcode-scanner-photo {
    position: relative;
    display: inline-flex;
    align-items: center;
    height: var(--er-control-md);
    padding: 0 var(--er-space-4);
    border: 1px solid var(--er-input);
    border-radius: var(--er-radius-control);
    background: var(--er-background);
    color: var(--er-foreground);
    font-size: 0.875rem;
    font-weight: var(--er-weight-medium);
    cursor: pointer;
  }

  .er-barcode-scanner-file {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    cursor: pointer;
  }

  .er-barcode-scanner-photo:has(:focus-visible) {
    outline: 2px solid var(--er-ring);
    outline-offset: 2px;
  }

  .er-barcode-scanner-hint {
    margin: 0;
    color: var(--er-muted-foreground);
    font-size: 0.875rem;
  }

  .er-barcode-scanner-hint:empty {
    display: none;
  }

  .er-barcode-scanner-manual {
    display: grid;
    gap: var(--er-space-2);
  }

  .er-barcode-scanner-manual-label {
    font-size: 0.875rem;
    font-weight: var(--er-weight-medium);
  }

  .er-barcode-scanner-manual-row {
    display: flex;
    gap: var(--er-space-2);
  }

  .er-barcode-scanner-error {
    margin: 0;
    color: var(--er-destructive);
    font-size: 0.8125rem;
  }
}
</style>
