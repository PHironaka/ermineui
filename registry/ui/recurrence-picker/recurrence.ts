
/**
 * How an event repeats, counted from its first date. The day of the month, the weekday of a monthly
 * rule ("the second Tuesday") and the day of a yearly one all come from that first date, so changing
 * the start moves them with it, the way calendar apps behave.
 */
export interface Recurrence {
  frequency: 'daily' | 'weekly' | 'monthly' | 'yearly'
  /** Every how many days, weeks, months or years. 1 or more. */
  interval: number
  /** Days of the week, 0 (Sunday) to 6 (Saturday), for a weekly rule. */
  weekdays: number[]
  /** A monthly rule falls on the same day number ("day 14") or the same weekday ("the second Tuesday"). */
  monthlyBy: 'day' | 'weekday'
  end: RecurrenceEnd
}

export type RecurrenceEnd = { type: 'never' } | { type: 'on'; date: string } | { type: 'after'; count: number }


// Small date helpers, the same as the calendar's, kept here so this file has no imports and runs on its own (on a server, in a test).
const DAY = 86_400_000
function parseDate(value: string | null | undefined): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? '')
  if (!match) return null
  const date = new Date(0)
  date.setUTCFullYear(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  return toDateString(date) === value ? date : null
}
const toDateString = (date: Date) => date.toISOString().slice(0, 10)
const addDays = (value: string, days: number) => toDateString(new Date(parseDate(value)!.getTime() + days * DAY))
const weekday = (value: string) => parseDate(value)?.getUTCDay() ?? 0
const formatDate = (value: string, locale: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(parseDate(value)!)

const MAX_STEPS = 10_000

/** Every week, on the start date's weekday, with no end. */
export function defaultRecurrence(start: string): Recurrence {
  return { frequency: 'weekly', interval: 1, weekdays: [weekday(start)], monthlyBy: 'day', end: { type: 'never' } }
}

const daysIn = (year: number, month: number) => new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
const ymd = (year: number, month: number, day: number) => {
  const date = new Date(0)
  date.setUTCFullYear(year, month, day)
  return toDateString(date)
}

/**
 * Which of its weekday in the month a date is: 1 to 4, or -1 for the last. A date in the
 * last seven days of its month counts as the last, so "the last Friday" stays true in short months.
 */
export function weekdayPosition(date: string): number {
  const parsed = parseDate(date)!
  const day = parsed.getUTCDate()
  if (day + 7 > daysIn(parsed.getUTCFullYear(), parsed.getUTCMonth())) return -1
  return Math.ceil(day / 7)
}

/** The nth weekday of a month (n = -1 for the last), or null when there is no fifth one. */
function nthWeekday(year: number, month: number, day: number, n: number): string | null {
  if (n === -1) {
    const last = daysIn(year, month)
    const lastDay = new Date(Date.UTC(year, month, last)).getUTCDay()
    return ymd(year, month, last - ((lastDay - day + 7) % 7))
  }
  const first = new Date(Date.UTC(year, month, 1)).getUTCDay()
  const date = 1 + ((day - first + 7) % 7) + (n - 1) * 7
  return date <= daysIn(year, month) ? ymd(year, month, date) : null
}

/**
 * The dates the rule falls on, from `start`, as 'YYYY-MM-DD', at most `limit` of them.
 * Months without the day (31 April, 29 February) are skipped, as in RFC 5545 and calendar apps.
 * Weeks start on Monday, as RFC 5545's default WKST does, which matters for every-other-week rules.
 */
export function occurrences(rule: Recurrence, start: string, limit = 10): string[] {
  const first = parseDate(start)
  if (!first) return []
  const interval = Math.max(1, Math.floor(rule.interval) || 1)
  const until = rule.end.type === 'on' ? rule.end.date : undefined
  const max = Math.min(limit, rule.end.type === 'after' ? Math.max(0, rule.end.count) : Infinity)
  const result: string[] = []
  const add = (date: string | null) => {
    if (!date || date < start || (until && date > until) || result.length >= max) return
    result.push(date)
  }
  const year = first.getUTCFullYear()
  const month = first.getUTCMonth()
  const day = first.getUTCDate()

  for (let step = 0; step < MAX_STEPS && result.length < max; step++) {
    let candidate: string | null = null
    if (rule.frequency === 'daily') {
      candidate = addDays(start, step * interval)
      add(candidate)
    } else if (rule.frequency === 'weekly') {
      const monday = addDays(start, -((weekday(start) + 6) % 7) + step * 7 * interval)
      candidate = monday
      const days = (rule.weekdays.length ? rule.weekdays : [weekday(start)]).map((value) => (value + 6) % 7).sort((a, b) => a - b)
      for (const offset of [...new Set(days)]) add(addDays(monday, offset))
    } else if (rule.frequency === 'monthly') {
      const target = month + step * interval
      const y = year + Math.floor(target / 12)
      const m = ((target % 12) + 12) % 12
      candidate = ymd(y, m, 1)
      add(rule.monthlyBy === 'weekday' ? nthWeekday(y, m, first.getUTCDay(), weekdayPosition(start)) : day <= daysIn(y, m) ? ymd(y, m, day) : null)
    } else {
      const y = year + step * interval
      candidate = ymd(y, month, 1)
      add(day <= daysIn(y, month) ? ymd(y, month, day) : null)
    }
    if (until && candidate > until) break
  }
  return result
}

const ORDINALS: Record<number, string> = { 1: 'first', 2: 'second', 3: 'third', 4: 'fourth', [-1]: 'last' }
// 4 January 2026 was a Sunday: adding a weekday number to it gives a date with that weekday.
const weekdayName = (value: number, locale: string, style: 'long' | 'short' = 'long') => formatDate(addDays('2026-01-04', value), locale, { weekday: style })
const list = (items: string[], locale: string) => new Intl.ListFormat(locale, { type: 'conjunction' }).format(items)

/** The rule in words, such as "Every 2 weeks on Monday and Wednesday, until Mar 1, 2027". English, with dates and weekday names in `locale`. */
export function describeRecurrence(rule: Recurrence, start: string, locale = 'en-US'): string {
  const n = Math.max(1, Math.floor(rule.interval) || 1)
  const unit = { daily: 'day', weekly: 'week', monthly: 'month', yearly: 'year' }[rule.frequency]
  let text = n === 1 ? `Every ${unit}` : `Every ${n} ${unit}s`
  if (rule.frequency === 'weekly') {
    const days = [...new Set(rule.weekdays.length ? rule.weekdays : [weekday(start)])].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7))
    if (n === 1 && days.join() === '1,2,3,4,5') text = 'Every weekday, Monday to Friday'
    else text += ` on ${list(days.map((value) => weekdayName(value, locale)), locale)}`
  } else if (rule.frequency === 'monthly') {
    text +=
      rule.monthlyBy === 'weekday'
        ? ` on the ${ORDINALS[weekdayPosition(start)]} ${weekdayName(weekday(start), locale)}`
        : ` on day ${Number(start.slice(8, 10))}`
  } else if (rule.frequency === 'yearly') {
    text += ` on ${formatDate(start, locale, { month: 'long', day: 'numeric' })}`
  }
  if (rule.end.type === 'on') text += `, until ${formatDate(rule.end.date, locale, { dateStyle: 'medium' })}`
  if (rule.end.type === 'after') text += rule.end.count === 1 ? ', once' : `, ${rule.end.count} times`
  return text
}

const BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']

/**
 * The rule as an RFC 5545 RRULE value, such as "FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,WE;UNTIL=20270301",
 * for a calendar file or a server. The start date goes in DTSTART beside it.
 */
export function toRRule(rule: Recurrence, start: string): string {
  const parts = [`FREQ=${rule.frequency.toUpperCase()}`]
  if (rule.interval > 1) parts.push(`INTERVAL=${Math.floor(rule.interval)}`)
  if (rule.frequency === 'weekly') {
    const days = [...new Set(rule.weekdays.length ? rule.weekdays : [weekday(start)])].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7))
    parts.push(`BYDAY=${days.map((value) => BYDAY[value]).join(',')}`)
  } else if (rule.frequency === 'monthly') {
    parts.push(rule.monthlyBy === 'weekday' ? `BYDAY=${weekdayPosition(start)}${BYDAY[weekday(start)]}` : `BYMONTHDAY=${Number(start.slice(8, 10))}`)
  } else if (rule.frequency === 'yearly') {
    parts.push(`BYMONTH=${Number(start.slice(5, 7))}`, `BYMONTHDAY=${Number(start.slice(8, 10))}`)
  }
  if (rule.end.type === 'on') parts.push(`UNTIL=${rule.end.date.replaceAll('-', '')}`)
  if (rule.end.type === 'after') parts.push(`COUNT=${rule.end.count}`)
  return parts.join(';')
}

/**
 * Reads an RRULE written by `toRRule` (or a calendar app, within what this picker can show) back into a rule.
 * "RRULE:" in front is allowed. Returns null for anything it cannot show, such as hourly rules or several BYMONTHDAY values.
 */
export function parseRRule(text: string): Recurrence | null {
  const fields = new Map(
    text
      .trim()
      .replace(/^RRULE:/i, '')
      .split(';')
      .filter(Boolean)
      .map((part) => {
        const [key, value = ''] = part.split('=')
        return [key!.toUpperCase(), value.toUpperCase()] as const
      }),
  )
  const frequency = fields.get('FREQ')?.toLowerCase()
  if (frequency !== 'daily' && frequency !== 'weekly' && frequency !== 'monthly' && frequency !== 'yearly') return null
  const interval = fields.has('INTERVAL') ? Number(fields.get('INTERVAL')) : 1
  if (!Number.isInteger(interval) || interval < 1) return null
  const byday = fields.get('BYDAY')?.split(',') ?? []
  if (fields.get('BYMONTHDAY')?.includes(',')) return null
  let weekdays: number[] = []
  let monthlyBy: Recurrence['monthlyBy'] = 'day'
  if (frequency === 'weekly') {
    weekdays = byday.map((value) => BYDAY.indexOf(value))
    if (weekdays.some((value) => value < 0)) return null
  } else if (frequency === 'monthly' && byday.length) {
    if (byday.length > 1 || !/^(-1|[1-4])(SU|MO|TU|WE|TH|FR|SA)$/.test(byday[0]!)) return null
    monthlyBy = 'weekday'
  }
  let end: RecurrenceEnd = { type: 'never' }
  const until = fields.get('UNTIL')
  const count = fields.get('COUNT')
  if (until) {
    const date = `${until.slice(0, 4)}-${until.slice(4, 6)}-${until.slice(6, 8)}`
    if (!parseDate(date)) return null
    end = { type: 'on', date }
  } else if (count) {
    if (!/^\d+$/.test(count) || Number(count) < 1) return null
    end = { type: 'after', count: Number(count) }
  }
  return { frequency, interval, weekdays, monthlyBy, end }
}
