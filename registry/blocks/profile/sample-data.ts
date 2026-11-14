/**
 * A made-up person so the block has something to show. Replace this file with your own, or pass
 * your own through the props of Profile.vue.
 */

export interface ProfileProject {
  name: string
  description: string
  href: string
  /** A short tag: the language, or "Public". */
  tag?: string
}

export interface ProfilePerson {
  name: string
  /** Their handle, without the @. */
  handle: string
  avatar?: string
  bio?: string
  location?: string
  website?: { label: string; href: string }
  /** When they joined, written out: "March 2021". */
  joined?: string
  stats?: Array<{ label: string; value: number }>
}

export const samplePerson: ProfilePerson = {
  name: 'Imani Okafor',
  handle: 'imani',
  bio: 'Lead developer at Ferngrove Studio. I build fast, quiet websites for architects and small shops.',
  location: 'Lagos and Lisbon',
  website: { label: 'ferngrove.example', href: 'https://ferngrove.example' },
  joined: 'March 2021',
  stats: [
    { label: 'Projects', value: 24 },
    { label: 'Followers', value: 1280 },
    { label: 'Following', value: 96 },
  ],
}

export const sampleProjects: ProfileProject[] = [
  { name: 'kiln-shop', description: 'A shop for a pottery studio, with stock that updates from the kiln log.', href: '#kiln-shop', tag: 'Vue' },
  { name: 'quiet-analytics', description: 'Visit counts without cookies, in 2 kB of script.', href: '#quiet-analytics', tag: 'TypeScript' },
  { name: 'plan-viewer', description: 'Floor plans that zoom and pan on a phone.', href: '#plan-viewer', tag: 'Vue' },
  { name: 'redirect-check', description: 'Checks a list of old addresses still land somewhere.', href: '#redirect-check', tag: 'Node' },
]

/**
 * A year of made-up activity ending on `end`, the same every time for the same end date.
 * Weekdays are busier than weekends, with a few quiet weeks.
 */
export function sampleActivity(end: Date = new Date()): Record<string, number> {
  const values: Record<string, number> = {}
  let seed = 7
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
  for (let back = 0; back < 371; back++) {
    const day = new Date(end.getFullYear(), end.getMonth(), end.getDate() - back)
    const weekend = day.getDay() === 0 || day.getDay() === 6
    const quiet = Math.floor(back / 7) % 9 === 4
    const count = quiet ? 0 : Math.floor(random() * (weekend ? 3 : 9))
    if (count) {
      const key = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`
      values[key] = count
    }
  }
  return values
}
