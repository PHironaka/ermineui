/** One time zone, ready to list: its IANA name, the place and region to show, and its offset from UTC at a given moment. */
export interface TimeZoneEntry {
  /** IANA name, such as 'America/New_York'. This is the value. */
  id: string
  /** The last part of the name, readable: 'New York'. */
  city: string
  /** The first part: 'America'. Empty for 'UTC'. */
  region: string
  /** Minutes ahead of UTC at that moment (negative behind it), daylight saving included. */
  offset: number
}

/** The visitor's own time zone, such as 'Europe/London'. */
export function localTimeZone(): string {
  return new Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
}

/** Minutes ahead of UTC in `zone` at the moment `at`; daylight saving is included, so it changes through the year. NaN for an unknown zone. */
export function timeZoneOffset(zone: string, at: Date = new Date()): number {
  let name: string | undefined
  try {
    name = new Intl.DateTimeFormat('en-US', { timeZone: zone, timeZoneName: 'longOffset' }).formatToParts(at).find((part) => part.type === 'timeZoneName')?.value
  } catch {
    return Number.NaN
  }
  const match = /GMT(?:([+-−])(\d{1,2})(?::?(\d{2}))?)?/.exec(name ?? '')
  if (!match) return Number.NaN
  if (!match[1]) return 0
  const minutes = Number(match[2]) * 60 + Number(match[3] ?? 0)
  return match[1] === '+' ? minutes : -minutes
}

/** An offset as 'GMT+5:30', 'GMT-5' or 'GMT'. ASCII minus, so it can be typed into a search. */
export function formatOffset(minutes: number): string {
  if (!minutes) return 'GMT'
  const sign = minutes > 0 ? '+' : '-'
  const hours = Math.floor(Math.abs(minutes) / 60)
  const rest = Math.abs(minutes) % 60
  return `GMT${sign}${hours}${rest ? `:${String(rest).padStart(2, '0')}` : ''}`
}

/**
 * Zones renamed since, which Chromium still lists under their old names. Shown and chosen under the new
 * name, which every browser also accepts, so a search for "Kyiv" or "Kolkata" finds them.
 */
export const renamedZones: Record<string, string> = {
  'Asia/Calcutta': 'Asia/Kolkata',
  'Asia/Katmandu': 'Asia/Kathmandu',
  'Asia/Saigon': 'Asia/Ho_Chi_Minh',
  'Asia/Rangoon': 'Asia/Yangon',
  'Asia/Ulan_Bator': 'Asia/Ulaanbaatar',
  'Asia/Dacca': 'Asia/Dhaka',
  'Asia/Thimbu': 'Asia/Thimphu',
  'Europe/Kiev': 'Europe/Kyiv',
  'America/Godthab': 'America/Nuuk',
  'Atlantic/Faeroe': 'Atlantic/Faroe',
  'Pacific/Ponape': 'Pacific/Pohnpei',
  'Pacific/Truk': 'Pacific/Chuuk',
  'Pacific/Enderbury': 'Pacific/Kanton',
}

/** Every zone the browser knows, or the ones given, with UTC first and the rest from west to east, then by place. */
export function timeZoneList(at: Date = new Date(), zones?: readonly string[]): TimeZoneEntry[] {
  const names = zones ?? ['UTC', ...(typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : [])]
  const seen = new Set<string>()
  const entries: TimeZoneEntry[] = []
  for (const listed of names) {
    const id = renamedZones[listed] ?? listed
    if (seen.has(id) || (id.startsWith('Etc/') && id !== 'Etc/UTC')) continue
    seen.add(id)
    const offset = timeZoneOffset(id, at)
    if (Number.isNaN(offset)) continue
    const parts = id.split('/')
    entries.push({ id, city: parts[parts.length - 1]!.replaceAll('_', ' '), region: parts.length > 1 ? parts[0]! : '', offset })
  }
  return entries.sort((a, b) => Number(b.id === 'UTC') - Number(a.id === 'UTC') || a.offset - b.offset || a.city.localeCompare(b.city, 'en'))
}
