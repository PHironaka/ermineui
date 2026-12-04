<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { BarcodeScanner, isValidGtin } from '../../../registry/ui/barcode-scanner'
import { Button } from '../../../registry/ui/button'
import { Confetti } from '../../../registry/ui/confetti'
import { Gantt, type GanttTask } from '../../../registry/ui/gantt'
import { Label } from '../../../registry/ui/label'
import { LogViewer } from '../../../registry/ui/log-viewer'
import { RecurrencePicker, toRRule, type Recurrence } from '../../../registry/ui/recurrence-picker'
import { SegmentedControl, SegmentedControlItem } from '../../../registry/ui/segmented-control'
import { TimezoneSelect } from '../../../registry/ui/timezone-select'
import { VoiceRecorder, formatDuration } from '../../../registry/ui/voice-recorder'
import Demo from '../Demo.vue'

// Recurrence picker: a meeting that starts on Tuesday 8 December 2026.
const meetingStart = '2026-12-08'
const repeat = ref<Recurrence>()
const rrule = computed(() => (repeat.value ? toRRule(repeat.value, meetingStart) : ''))

// Time zone select: offsets worked out for a fixed moment, so the demo and its tests stay the same.
const zone = ref<string>()
const zoneMoment = new Date('2026-12-03T12:00:00Z')

// Log viewer: a build log with colours, the same every time, and a button that keeps it coming.
const steps = ['Installing dependencies', 'Compiling TypeScript', 'Bundling client', 'Optimising images', 'Uploading assets', 'Warming caches']
function logLine(index: number): string {
  const time = `[${String(Math.floor(index / 60) % 60).padStart(2, '0')}:${String(index % 60).padStart(2, '0')}]`
  if (index % 97 === 13) return `${time} \x1b[31mERROR\x1b[0m request to registry timed out, retrying (${(index % 3) + 1}/3)`
  if (index % 41 === 7) return `${time} \x1b[33mWARN\x1b[0m  image ${index}.png is larger than 1 MB`
  if (index % 50 === 0) return `${time} \x1b[1;32m✓\x1b[0m ${steps[(index / 50) % steps.length]} done in \x1b[1m${((index % 17) / 4 + 0.4).toFixed(1)}s\x1b[22m`
  if (index % 9 === 0) return `${time} \x1b[2mdebug\x1b[22m cache hit for chunk-${(index * 2654435761) % 4096}`
  return `${time} \x1b[36mINFO\x1b[0m  ${steps[Math.floor(index / 50) % steps.length]}: ${index % 50}/50`
}
const logLines = ref(Array.from({ length: 2000 }, (_, index) => logLine(index)))
const streaming = ref(false)
let logTimer: ReturnType<typeof setInterval> | undefined
function toggleStream() {
  streaming.value = !streaming.value
  clearInterval(logTimer)
  if (streaming.value) {
    logTimer = setInterval(() => {
      logLines.value = [...logLines.value, logLine(logLines.value.length), logLine(logLines.value.length + 1)]
    }, 400)
  }
}
function addLines(count: number) {
  logLines.value = [...logLines.value, ...Array.from({ length: count }, (_, offset) => logLine(logLines.value.length + offset))]
}
onBeforeUnmount(() => clearInterval(logTimer))

// Barcode scanner: a typed product number has to have the right check digit.
const scanEvent = ref('nothing scanned yet')
const checkCode = (value: string) => (/^[\d\s-]+$/.test(value) && !isValidGtin(value) ? 'That number’s last digit does not match. Check it and try again.' : undefined)

// Voice recorder
const voiceEvent = ref('nothing saved yet')

// Gantt: a small launch plan around 9 December 2026.
const ganttTasks = ref<GanttTask[]>([
  { id: 'research', name: 'Research', start: '2026-11-30', end: '2026-12-04', progress: 1, group: 'Discovery' },
  { id: 'sketches', name: 'Sketches', start: '2026-12-03', end: '2026-12-08', progress: 0.6, group: 'Discovery' },
  { id: 'design', name: 'Visual design', start: '2026-12-09', end: '2026-12-16', progress: 0.1, dependsOn: ['sketches'], group: 'Build' },
  { id: 'build', name: 'Build pages', start: '2026-12-14', end: '2026-12-23', dependsOn: ['research'], group: 'Build' },
  { id: 'content', name: 'Write content', start: '2026-12-10', end: '2026-12-18', group: 'Build' },
  { id: 'qa', name: 'Testing', start: '2026-12-24', end: '2026-12-30', dependsOn: ['build', 'content'], group: 'Launch' },
  { id: 'launch', name: 'Launch', start: '2026-12-31', end: '2026-12-31', milestone: true, dependsOn: ['qa'], group: 'Launch' },
])
const ganttZoom = ref<'day' | 'week' | 'month'>('day')
const ganttEvent = ref('nothing changed yet')

// Confetti
const confettiFired = ref(0)
const confettiDone = ref(0)
</script>

<template>
  <Demo name="recurrence-picker" title="Recurrence picker" description="How a meeting repeats: every few days, weeks, months or years, on chosen weekdays or “the second Tuesday”, until a date or a number of times. The rule is said in words, the next dates are listed, and it comes out as an RRULE.">
    <div class="stack" style="max-width: 30rem">
      <RecurrencePicker v-model="repeat" :start="meetingStart" name="repeat" label="Repeat the weekly review" />
      <p class="readout">{{ rrule }}</p>
    </div>
  </Demo>

  <Demo name="timezone-select" title="Time zone select" description="Every time zone the browser knows, from west to east, with its offset from GMT and the time there. Search by city, region or offset, such as “tokyo”, “europe” or “GMT+5:30”.">
    <div class="stack">
      <Label for="tz-demo">Meeting time zone</Label>
      <TimezoneSelect id="tz-demo" v-model="zone" :at="zoneMoment" name="timezone" />
      <p class="readout">{{ zone ?? 'none chosen' }}</p>
    </div>
  </Demo>

  <Demo name="log-viewer" title="Log viewer" description="A build log of two thousand lines with colours, drawn a screenful at a time. It follows the newest line until you scroll up; search steps through the matches with Enter, and the filter keeps warnings and errors." wide>
    <div class="stack" style="max-width: none">
      <div class="row">
        <Button variant="outline" size="sm" :aria-pressed="streaming" @click="toggleStream">{{ streaming ? 'Stop the build' : 'Run the build' }}</Button>
        <Button variant="outline" size="sm" @click="addLines(5)">Add 5 lines</Button>
      </div>
      <LogViewer :lines="logLines" label="Build log" height="18rem" />
    </div>
  </Demo>

  <Demo name="barcode-scanner" title="Barcode scanner" description="Reads QR codes and product barcodes with the camera, or from a photo, using the browser’s own detector. The camera opens only when asked. Typing the number always works: try 4006381333931, then change its last digit.">
    <div class="stack">
      <BarcodeScanner :validate="checkCode" @detect="(result) => (scanEvent = `${result.source}: ${result.value} (${result.format})`)" />
      <p class="readout">{{ scanEvent }}</p>
    </div>
  </Demo>

  <Demo name="voice-recorder" title="Voice recorder" description="Record from the microphone with a live waveform, pause and carry on, then play it back before using it. Nothing is sent anywhere.">
    <div class="stack">
      <VoiceRecorder :max-duration="60" save-label="Send" @save="(blob, details) => (voiceEvent = `saved ${formatDuration(details.duration)} as ${blob.type || 'audio'}`)" @delete="voiceEvent = 'deleted'" />
      <p class="readout">{{ voiceEvent }}</p>
    </div>
  </Demo>

  <Demo name="gantt" title="Gantt" description="A plan as bars on a timeline, grouped, with progress, a milestone, arrows for what waits on what and a line for today (9 December here). Drag a bar or its ends, or focus one and use the arrow keys; Shift with an arrow changes its length. A task that starts before what it waits on is flagged." wide>
    <div class="stack" style="max-width: none">
      <SegmentedControl v-model="ganttZoom" label="Zoom" size="sm" style="justify-self: start">
        <SegmentedControlItem value="day">Days</SegmentedControlItem>
        <SegmentedControlItem value="week">Weeks</SegmentedControlItem>
        <SegmentedControlItem value="month">Months</SegmentedControlItem>
      </SegmentedControl>
      <Gantt
        v-model:tasks="ganttTasks"
        :zoom="ganttZoom"
        today="2026-12-09"
        label="Launch plan"
        @change="(task) => (ganttEvent = `${task.id}: ${task.start} → ${task.end}`)"
        @open="(task) => (ganttEvent = `opened ${task.id}`)"
      />
      <p class="readout">{{ ganttEvent }}</p>
    </div>
  </Demo>

  <Demo name="confetti" title="Confetti" description="A burst from the button, in the theme’s chart colours, for a moment worth marking. Readers who ask for less motion get nothing, so it should never be the only sign that something worked.">
    <div class="stack" style="justify-items: center">
      <Confetti :fire="confettiFired" @done="confettiDone++">
        <Button @click="confettiFired++">Celebrate</Button>
      </Confetti>
      <p class="readout">fired {{ confettiFired }} · done {{ confettiDone }}</p>
    </div>
  </Demo>
</template>
