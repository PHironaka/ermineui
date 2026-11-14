export interface RelativeOptions {
  /** BCP 47 locale. Default "en-US", fixed so a server and a browser write the same words. */
  locale?: string
  /** "long": "3 minutes ago"; "short": "3 min. ago"; "narrow": "3m ago" (wording varies by locale). */
  style?: 'long' | 'short' | 'narrow'
  /** "auto" allows words such as "yesterday" and "now"; "always" keeps numbers: "1 day ago". */
  numeric?: 'auto' | 'always'
}

const SECOND = 1000
const MINUTE = 60 * SECOND
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const WEEK = 7 * DAY
const MONTH = 30.44 * DAY
const YEAR = 365.25 * DAY

/** Each unit, the size of one, and up to how far away it is used before the next one takes over. */
const LADDER: Array<[Intl.RelativeTimeFormatUnit, number, number]> = [
  ['second', SECOND, 45 * SECOND],
  ['minute', MINUTE, 45 * MINUTE],
  ['hour', HOUR, 22 * HOUR],
  ['day', DAY, 6.5 * DAY],
  ['week', WEEK, 4 * WEEK],
  ['month', MONTH, 11 * MONTH],
  ['year', YEAR, Infinity],
]

/**
 * How long ago (or how far ahead) `date` is from `now`, in words, and how many milliseconds
 * until those words would change, so a display knows when to look again.
 */
export function relativeTime(date: Date | number | string, now: number, options: RelativeOptions = {}): { text: string; refreshIn: number } {
  // A Date is read directly rather than copied: copying through `new Date(date)` loses the time with some replaced Date classes (test clocks).
  const time = typeof date === 'object' ? date.getTime() : new Date(date).getTime()
  if (Number.isNaN(time)) return { text: '', refreshIn: Infinity }
  const format = new Intl.RelativeTimeFormat(options.locale ?? 'en-US', { style: options.style ?? 'long', numeric: options.numeric ?? 'auto' })
  const diff = time - now
  const distance = Math.abs(diff)
  for (const [unit, size, limit] of LADDER) {
    if (distance >= limit) continue
    // Under 45 seconds is "now"; seconds are not counted out one by one.
    if (unit === 'second') return { text: format.format(0, 'second'), refreshIn: 45 * SECOND - distance }
    const count = Math.round(diff / size)
    // The words change when the count rounds to another number: up for a time that has passed,
    // down for one still to come. A past time also changes when it moves on to the next unit.
    const k = Math.abs(count)
    const refreshIn = diff <= 0 ? Math.min((k + 0.5) * size - distance, limit - distance) + 1 : distance - (k - 0.5) * size + 1
    return { text: format.format(count, unit), refreshIn: Math.max(SECOND, refreshIn) }
  }
  return { text: '', refreshIn: Infinity }
}
