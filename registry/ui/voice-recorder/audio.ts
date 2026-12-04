/** Seconds as "0:07" or "12:30", or "1:02:03" past an hour. */
export function formatDuration(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds))
  const hours = Math.floor(whole / 3600)
  const minutes = Math.floor((whole % 3600) / 60)
  const rest = String(whole % 60).padStart(2, '0')
  return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${rest}` : `${minutes}:${rest}`
}

/** Seconds as words for screen readers: "1 minute 5 seconds". */
export function spokenDuration(seconds: number): string {
  const whole = Math.max(0, Math.round(seconds))
  const minutes = Math.floor(whole / 60)
  const rest = whole % 60
  const parts = []
  if (minutes) parts.push(`${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`)
  if (rest || !minutes) parts.push(`${rest} ${rest === 1 ? 'second' : 'seconds'}`)
  return parts.join(' ')
}

/**
 * Loudness levels (0 to 1) squeezed or stretched to `count` bars, keeping the loudest level in each
 * stretch so short peaks stay visible. Used to draw a whole recording at any width.
 */
export function resamplePeaks(levels: readonly number[], count: number): number[] {
  if (count <= 0) return []
  if (!levels.length) return Array(count).fill(0)
  return Array.from({ length: count }, (_, index) => {
    const from = Math.floor((index * levels.length) / count)
    const to = Math.max(from + 1, Math.floor(((index + 1) * levels.length) / count))
    let peak = 0
    for (let at = from; at < to && at < levels.length; at++) peak = Math.max(peak, levels[at]!)
    return peak
  })
}

/** Root-mean-square loudness of one frame of samples centred on 128 (an AnalyserNode's byte data), scaled to about 0–1. */
export function frameLevel(samples: ArrayLike<number>): number {
  if (!samples.length) return 0
  let sum = 0
  for (let index = 0; index < samples.length; index++) {
    const value = (samples[index]! - 128) / 128
    sum += value * value
  }
  // Speech rarely passes 0.3 RMS; scaling up makes a normal voice fill most of the height.
  return Math.min(1, Math.sqrt(sum / samples.length) * 3)
}

/** A file type this browser can record to, preferring Opus in WebM, then MP4 (Safari). Empty lets the browser choose. */
export function recordingType(isSupported: (type: string) => boolean): string {
  return ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'].find((type) => isSupported(type)) ?? ''
}
