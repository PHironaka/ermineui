/**
 * Made-up features so the block has something to show. Replace this file with your own, or pass
 * your own through the props of FeatureGrid.vue.
 */
import type { IconName } from '../../ui/icon'

export interface Feature {
  title: string
  description: string
  /** A built-in icon name. Leave out for none. */
  icon?: IconName
  /** Makes the title a link to more about this feature. */
  href?: string
}

export const sampleFeatureIntro = {
  eyebrow: 'Why Northwind',
  title: 'Everything a small team needs to ship',
  description: 'One place for the code, the servers and the numbers, priced for teams of five, not five hundred.',
}

export const sampleFeatures: Feature[] = [
  { icon: 'upload', title: 'Push to deploy', description: 'Every push builds and goes live in under a minute, with a preview link for each branch.' },
  { icon: 'globe', title: 'Close to every reader', description: 'Pages are served from 40 cities, so the first byte arrives quickly wherever people are.' },
  { icon: 'shield', title: 'Safe by default', description: 'Certificates, backups and security updates happen without anyone having to remember them.' },
  { icon: 'bar-chart', title: 'Numbers without cookies', description: 'See visits, sources and slow pages, without a consent banner or a tracking script.' },
  { icon: 'users', title: 'Built for teams', description: 'Invite the whole team; roles keep billing and production in the right hands.' },
  { icon: 'refresh', title: 'Undo any release', description: 'Every deploy is kept, so going back to yesterday is one click, not a late night.' },
]
