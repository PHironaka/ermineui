/**
 * Made-up releases so the block has something to show. Replace this file with your own, or pass
 * your own through the props of Changelog.vue.
 */

export type ChangeKind = 'new' | 'improved' | 'fixed'

export interface Change {
  kind: ChangeKind
  text: string
}

export interface Release {
  version: string
  /** When it shipped, written out: "3 November 2026". */
  date: string
  /** The same day as an ISO date, for machines. */
  datetime?: string
  /** A sentence about the release as a whole. */
  summary?: string
  changes: Change[]
}

export const sampleReleases: Release[] = [
  {
    version: '4.2.0',
    date: '3 November 2026',
    datetime: '2026-11-03',
    summary: 'Rollbacks now take about a second, and environment variables get a history.',
    changes: [
      { kind: 'new', text: 'Roll back to any earlier deploy instantly, without rebuilding.' },
      { kind: 'new', text: 'See who changed an environment variable, and when.' },
      { kind: 'improved', text: 'The deploy log streams as it happens instead of arriving at the end.' },
      { kind: 'fixed', text: 'Preview links no longer expire while a branch is still open.' },
    ],
  },
  {
    version: '4.1.3',
    date: '21 October 2026',
    datetime: '2026-10-21',
    changes: [
      { kind: 'fixed', text: 'Custom domains with uppercase letters are matched correctly.' },
      { kind: 'fixed', text: 'The usage page shows the right month after the clocks change.' },
    ],
  },
  {
    version: '4.1.0',
    date: '7 October 2026',
    datetime: '2026-10-07',
    summary: 'Analytics without cookies, built in.',
    changes: [
      { kind: 'new', text: 'Visits, sources and slow pages for every site, with no script to add.' },
      { kind: 'improved', text: 'Builds start about 40% sooner after a push.' },
    ],
  },
]
