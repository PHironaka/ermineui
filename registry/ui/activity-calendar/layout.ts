/** Dates here are "YYYY-MM-DD" strings, worked on in UTC so no time zone or clock change shifts a day. */

const DAY = 86_400_000

const toTime = (date: string) => Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)))
const toDate = (time: number) => new Date(time).toISOString().slice(0, 10)

export interface ActivityDay {
  date: string
  count: number
  /** 0 for none, then 1 to 4 for a quarter, a half, three quarters and all of the busiest day. */
  level: number
  /** Week column, from 0. */
  week: number
  /** Row, from 0, counted from the first day of the week. */
  row: number
}

export interface ActivityLayout {
  /** Every day in the range, in date order. */
  days: ActivityDay[]
  weeks: number
  /** Where each month starts, for the labels along the top. */
  months: Array<{ week: number; month: number; year: number }>
  total: number
  max: number
}

/**
 * Lays out `weeks` weeks of days ending on `end`, one column per week, starting each column on
 * `weekStart` (0 is Sunday, 1 is Monday). The first column may begin before the range: those
 * days are left out, as are any after `end`.
 */
export function activityLayout(values: Record<string, number>, end: string, weeks: number, weekStart = 0): ActivityLayout {
  const last = toTime(end)
  const first = last - (weeks * 7 - 1) * DAY
  // Back to the start of the week the first day falls in.
  const offset = (new Date(first).getUTCDay() - weekStart + 7) % 7
  const origin = first - offset * DAY

  let max = 0
  let total = 0
  const counts: number[] = []
  for (let time = first; time <= last; time += DAY) {
    const count = Math.max(0, Number(values[toDate(time)]) || 0)
    counts.push(count)
    total += count
    max = Math.max(max, count)
  }

  const days: ActivityDay[] = counts.map((count, index) => {
    const time = first + index * DAY
    const since = (time - origin) / DAY
    return { date: toDate(time), count, level: count === 0 ? 0 : Math.max(1, Math.ceil((count / max) * 4)), week: Math.floor(since / 7), row: since % 7 }
  })

  // A month is labelled over the column holding its first day. The partial month the range starts in
  // is labelled over the first column, unless the next label would crowd it (labels need 3 columns).
  const months: ActivityLayout['months'] = []
  const label = (day: ActivityDay) => ({ week: day.week, month: Number(day.date.slice(5, 7)) - 1, year: Number(day.date.slice(0, 4)) })
  for (const day of days) if (day.date.endsWith('-01')) months.push(label(day))
  if (days.length && !days[0]!.date.endsWith('-01') && (months[0]?.week ?? Infinity) >= 3) months.unshift(label(days[0]!))

  const columns = days.length ? days[days.length - 1]!.week + 1 : 0
  return { days, weeks: columns, months, total, max }
}

/** The day `delta` days from `date`. */
export function shiftDate(date: string, delta: number): string {
  return toDate(toTime(date) + delta * DAY)
}

/** Today in the visitor's time zone. */
export function localToday(): string {
  const now = new Date()
  return toDate(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))
}
