/**
 * Dates are plain 'YYYY-MM-DD' strings, the format <input type="date"> uses: no time
 * and no time zone, so a date never shifts by a day between server and browser.
 * Strings in this format sort in date order, so they can be compared with < and >.
 */

const DAY = 86_400_000

/** The date as a Date at UTC midnight, or null if the string is not a real date. */
export function parseDate(value: string | null | undefined): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? '')
  if (!match) return null
  const date = new Date(0)
  date.setUTCFullYear(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  // Rejects overflow such as 2026-02-31, which Date would roll into March.
  return toDateString(date) === value ? date : null
}

export function toDateString(date: Date): string {
  return date.toISOString().slice(0, 10)
}

/** Today in the visitor's own time zone. */
export function today(): string {
  const now = new Date()
  return toDateString(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())))
}

export function addDays(value: string, days: number): string {
  const date = parseDate(value)
  return date ? toDateString(new Date(date.getTime() + days * DAY)) : value
}

/** Same day in another month, pulled back to the last day when that month is shorter. */
export function addMonths(value: string, months: number): string {
  const date = parseDate(value)
  if (!date) return value
  const first = new Date(0)
  first.setUTCFullYear(date.getUTCFullYear(), date.getUTCMonth() + months, 1)
  const daysInMonth = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate()
  first.setUTCDate(Math.min(date.getUTCDate(), daysInMonth))
  return toDateString(first)
}

export function startOfMonth(value: string): string {
  return `${value.slice(0, 7)}-01`
}

/** Day of the week, 0 (Sunday) to 6 (Saturday). */
export function weekday(value: string): number {
  return parseDate(value)?.getUTCDay() ?? 0
}

/** Formats a date string for display. Returns '' for anything that is not a date. */
export function formatDate(value: string | null | undefined, locale: string, options: Intl.DateTimeFormatOptions): string {
  const date = parseDate(value)
  return date ? new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(date) : ''
}

const pad = (value: number, length = 2) => String(value).padStart(length, '0')

function build(year: number, month: number, day: number): string | null {
  if (!(year >= 1 && year <= 9999)) return null
  const value = `${pad(year, 4)}-${pad(month)}-${pad(day)}`
  return parseDate(value) ? value : null
}

/** Where day, month and year come in the locale's numeric dates: month, day, year for en-US. */
function numericOrder(locale: string): ('day' | 'month' | 'year')[] {
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    timeZone: 'UTC',
  })
    .formatToParts(new Date(Date.UTC(2026, 10, 23)))
    .map((part) => part.type)
    .filter((type): type is 'day' | 'month' | 'year' => type === 'day' || type === 'month' || type === 'year')
}

/** Each month's long and short name in the locale, lower case and without a trailing full stop. */
function monthNames(locale: string): [string, string][] {
  const name = (month: number, style: 'long' | 'short') =>
    new Intl.DateTimeFormat(locale, { month: style, timeZone: 'UTC' })
      .format(new Date(Date.UTC(2026, month, 1)))
      .toLocaleLowerCase(locale)
      .replace(/\.$/, '')
  return Array.from({ length: 12 }, (_, month) => [name(month, 'long'), name(month, 'short')])
}

/**
 * Reads a date someone typed, as 'YYYY-MM-DD', or null if it cannot be read or does not exist.
 * Accepts '2026-03-05', numbers in the locale's own order ('3/5/2026' in en-US, '5.3.26' in de),
 * and month names in the locale's language ('Mar 5, 2026', '5 march'). A missing year is `year`;
 * a two-digit year is in the 2000s.
 */
export function parseTypedDate(text: string, locale = 'en-US', year = Number(today().slice(0, 4))): string | null {
  const input = text.trim().toLocaleLowerCase(locale)
  if (!input) return null
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(input)
  if (iso) return build(Number(iso[1]), Number(iso[2]), Number(iso[3]))

  const fullYear = (digits: string) => (digits.length <= 2 ? 2000 + Number(digits) : Number(digits))
  const numbers = input.match(/\d+/g) ?? []
  const words = input.match(/\p{L}+/gu) ?? []

  // A month written as a word, such as "Mar" or "septembre".
  const names = monthNames(locale)
  const month = words.map((word) => names.findIndex(([long, short]) => word === short || (word.length >= 3 && long.startsWith(word)))).find((index) => index >= 0)
  if (month !== undefined) {
    if (numbers.length === 1 && numbers[0]!.length <= 2) return build(year, month + 1, Number(numbers[0]))
    if (numbers.length !== 2) return null
    const [first, second] = numbers as [string, string]
    // "2026 Mar 5" or "Mar 5 2026": the four-digit one is the year.
    if (first.length === 4) return build(Number(first), month + 1, Number(second))
    return build(fullYear(second), month + 1, Number(first))
  }

  // All numbers: in the locale's order, with or without the year.
  if (words.length) return null
  if (numbers.length === 3 && numbers[0]!.length === 4) return build(Number(numbers[0]), Number(numbers[1]), Number(numbers[2]))
  const order = numericOrder(locale)
  if (numbers.length === 3) {
    const part = (type: 'day' | 'month' | 'year') => numbers[order.indexOf(type)]!
    return build(fullYear(part('year')), Number(part('month')), Number(part('day')))
  }
  if (numbers.length === 2) {
    const short = order.filter((type) => type !== 'year')
    return build(year, Number(numbers[short.indexOf('month')]), Number(numbers[short.indexOf('day')]))
  }
  return null
}
