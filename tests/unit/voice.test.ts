import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatDuration, frameLevel, recordingType, resamplePeaks, spokenDuration } from '../../registry/ui/voice-recorder/audio.ts'

test('durations are written as a clock and as words', () => {
  assert.equal(formatDuration(7.9), '0:07')
  assert.equal(formatDuration(750), '12:30')
  assert.equal(formatDuration(3723), '1:02:03')
  assert.equal(formatDuration(-1), '0:00')
  assert.equal(spokenDuration(65), '1 minute 5 seconds')
  assert.equal(spokenDuration(120), '2 minutes')
  assert.equal(spokenDuration(0.2), '0 seconds')
  assert.equal(spokenDuration(1), '1 second')
})

test('resamplePeaks keeps the loudest level in each stretch', () => {
  assert.deepEqual(resamplePeaks([0.1, 0.9, 0.2, 0.3], 2), [0.9, 0.3])
  assert.deepEqual(resamplePeaks([0.5], 3), [0.5, 0.5, 0.5])
  assert.deepEqual(resamplePeaks([], 2), [0, 0])
  assert.deepEqual(resamplePeaks([1, 2], 0), [])
})

test('frameLevel is zero for silence and grows with loudness', () => {
  assert.equal(frameLevel(new Uint8Array(64).fill(128)), 0)
  const quiet = frameLevel(Uint8Array.from({ length: 64 }, (_, i) => (i % 2 ? 133 : 123)))
  const loud = frameLevel(Uint8Array.from({ length: 64 }, (_, i) => (i % 2 ? 170 : 86)))
  assert.ok(quiet > 0 && loud > quiet && loud <= 1)
})

test('recordingType prefers WebM Opus, then MP4', () => {
  assert.equal(recordingType(() => true), 'audio/webm;codecs=opus')
  assert.equal(recordingType((type) => type === 'audio/mp4'), 'audio/mp4')
  assert.equal(recordingType(() => false), '')
})
