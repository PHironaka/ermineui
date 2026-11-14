/**
 * Made-up choices so the block has something to show. Replace this file with your own, or pass
 * your own through the props of Onboarding.vue.
 */

export interface OnboardingChoice {
  value: string
  label: string
  description?: string
}

// A type, not an interface, so it can be checked as a plain record of fields.
export type OnboardingValues = {
  name: string
  role: string
  team: string
  size: string
  goals: string[]
  tips: boolean
}

export const sampleRoles = ['Developer', 'Designer', 'Product manager', 'Founder', 'Something else']

export const sampleTeamSizes: OnboardingChoice[] = [
  { value: '1', label: 'Just me' },
  { value: '2-10', label: '2 to 10 people' },
  { value: '11-50', label: '11 to 50 people' },
  { value: '51+', label: 'More than 50' },
]

export const sampleGoals: OnboardingChoice[] = [
  { value: 'deploy', label: 'Put a site online', description: 'Connect a repository and deploy it.' },
  { value: 'analytics', label: 'See who visits', description: 'Visits and sources, without cookies.' },
  { value: 'storage', label: 'Store files', description: 'Images, downloads and backups.' },
  { value: 'team', label: 'Bring in my team', description: 'Invite people and set their roles.' },
]
