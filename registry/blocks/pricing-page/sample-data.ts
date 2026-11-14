/**
 * Made-up plans so the block has something to show. Replace this file with your own, or pass your
 * own through the props of PricingPage.vue.
 */
import type { ComparisonGroup } from '../../ui/comparison-table'
import type { PricingPlan } from '../../ui/pricing-table'

export interface PricingQuestion {
  question: string
  answer: string
}

export const samplePricingIntro = {
  eyebrow: 'Pricing',
  title: 'Pay for what the team uses',
  description: 'Start free, and move up when you need more. Every plan includes previews, certificates and backups.',
}

export const samplePricingPlans: PricingPlan[] = [
  {
    id: 'hobby',
    name: 'Hobby',
    description: 'For a personal site or a side project.',
    price: 0,
    features: ['1 project', '100 GB of traffic a month', 'Custom domain'],
    cta: 'Start free',
  },
  {
    id: 'team',
    name: 'Team',
    description: 'For a small team shipping every day.',
    price: { monthly: 24, yearly: 20 },
    features: ['Unlimited projects', '1 TB of traffic a month', 'Analytics', 'Roles and audit log'],
    cta: 'Try Team free for 14 days',
    featured: true,
    badge: 'Most popular',
  },
  {
    id: 'business',
    name: 'Business',
    description: 'For companies with rules to follow.',
    priceLabel: 'Talk to us',
    features: ['Everything in Team', 'Single sign-on', 'A contract and invoices', 'Support within the hour'],
    cta: 'Contact sales',
  },
]

export const samplePricingComparison: ComparisonGroup[] = [
  {
    title: 'Hosting',
    rows: [
      { label: 'Projects', values: { hobby: '1', team: 'Unlimited', business: 'Unlimited' } },
      { label: 'Traffic each month', values: { hobby: '100 GB', team: '1 TB', business: 'Agreed with you' } },
      { label: 'Preview for every branch', values: { hobby: true, team: true, business: true } },
    ],
  },
  {
    title: 'Team',
    rows: [
      { label: 'Members', values: { hobby: '1', team: 'Up to 20', business: 'Unlimited' } },
      { label: 'Roles and audit log', values: { hobby: false, team: true, business: true } },
      { label: 'Single sign-on', hint: 'SAML, with Okta, Entra and Google', values: { hobby: false, team: false, business: true } },
    ],
  },
  {
    title: 'Support',
    rows: [
      { label: 'Community forum', values: { hobby: true, team: true, business: true } },
      { label: 'Email', values: { hobby: false, team: 'Next working day', business: 'Within the hour' } },
    ],
  },
]

export const samplePricingQuestions: PricingQuestion[] = [
  { question: 'Do I need a card for the free trial?', answer: 'No. You choose a plan at the end of the 14 days, or you go back to Hobby and keep your projects.' },
  { question: 'Can I change plans later?', answer: 'Yes, at any time. Moving up takes effect at once and is charged for the days left; moving down takes effect at the next bill.' },
  { question: 'What counts as a member?', answer: 'Anyone who can sign in to the team. People who only open preview links do not count.' },
]
