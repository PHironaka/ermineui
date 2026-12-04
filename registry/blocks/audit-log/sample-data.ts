import type { AuditEvent } from './audit'

/** Made-up events so the block has something to show: a month of a small team's activity, newest on 3 December 2026. */

const people = [
  { name: 'Ada Brennan', email: 'ada@northwind.example', kind: 'user' as const },
  { name: 'Jonah Pike', email: 'jonah@northwind.example', kind: 'user' as const },
  { name: 'Lena Sørensen', email: 'lena@northwind.example', kind: 'user' as const },
  { name: 'Cyrus Vale', email: 'cyrus@northwind.example', kind: 'user' as const },
]
const ciKey = { name: 'CI deploy key', kind: 'api-key' as const }
const system = { name: 'Northwind', kind: 'system' as const }
const ips = ['203.0.113.24', '198.51.100.7', '192.0.2.181', '203.0.113.90']
const places = ['Portland, US', 'Copenhagen, DK', 'Lisbon, PT', 'Toronto, CA']
const agents = ['Firefox 133 on macOS', 'Chrome 131 on Windows', 'Safari 18 on iPhone', 'Chrome 131 on macOS']

type Template = Omit<AuditEvent, 'id' | 'at' | 'actor' | 'ip' | 'location' | 'userAgent'> & { by?: 'key' | 'system' }

const templates: Template[] = [
  { action: 'deploy.created', category: 'Deploys', summary: 'deployed main to production', target: { type: 'Project', name: 'marketing-site' }, by: 'key', metadata: { commit: '8f3c2a1', branch: 'main', duration_ms: 41200 } },
  { action: 'deploy.rolled_back', category: 'Deploys', summary: 'rolled production back to the previous deploy', target: { type: 'Project', name: 'marketing-site' }, severity: 'warning', metadata: { from: 'dpl_91x', to: 'dpl_90q' } },
  { action: 'member.invited', category: 'Members', summary: 'invited kit@northwind.example as a viewer', target: { type: 'Member', name: 'kit@northwind.example' } },
  { action: 'member.role_changed', category: 'Members', summary: 'made Jonah Pike an admin', target: { type: 'Member', name: 'Jonah Pike' }, changes: { role: ['member', 'admin'] } },
  { action: 'member.removed', category: 'Members', summary: 'removed Gus Ward from the team', target: { type: 'Member', name: 'Gus Ward' }, severity: 'warning' },
  { action: 'api_key.created', category: 'Security', summary: 'created the API key “Staging read-only”', target: { type: 'API key', name: 'Staging read-only' }, metadata: { scopes: ['read'], expires: '2027-03-01' } },
  { action: 'api_key.revoked', category: 'Security', summary: 'revoked the API key “Old laptop”', target: { type: 'API key', name: 'Old laptop' }, severity: 'warning' },
  { action: 'auth.sign_in_failed', category: 'Security', summary: 'failed to sign in (wrong code)', severity: 'critical', metadata: { attempts: 3, method: 'totp' } },
  { action: 'auth.two_factor_enabled', category: 'Security', summary: 'turned on two-step sign-in' },
  { action: 'billing.plan_changed', category: 'Billing', summary: 'moved the team to the Business plan', target: { type: 'Plan', name: 'Business' }, changes: { plan: ['Team', 'Business'], seats: [5, 10] } },
  { action: 'billing.invoice_paid', category: 'Billing', summary: 'paid invoice INV-2026-011', target: { type: 'Invoice', name: 'INV-2026-011' }, by: 'system', metadata: { amount: 240, currency: 'USD' } },
  { action: 'settings.domain_added', category: 'Settings', summary: 'added the domain docs.northwind.example', target: { type: 'Domain', name: 'docs.northwind.example' } },
  { action: 'settings.env_changed', category: 'Settings', summary: 'changed 2 environment variables in production', target: { type: 'Project', name: 'api' }, changes: { DATABASE_POOL: ['10', '20'], LOG_LEVEL: ['info', 'warn'] } },
]

const start = Date.UTC(2026, 11, 3, 17, 40)
export const sampleAuditEvents: AuditEvent[] = Array.from({ length: 160 }, (_, index) => {
  // A fixed pattern rather than random numbers, so the demo and its tests see the same month every time.
  const template = templates[(index * 7) % templates.length]!
  const person = people[(index * 3) % people.length]!
  const actor = template.by === 'key' ? ciKey : template.by === 'system' ? system : person
  const slot = (index * 5) % 4
  const { by: _by, ...rest } = template
  return {
    id: `evt_${String(160 - index).padStart(4, '0')}`,
    at: new Date(start - index * 4.5 * 3_600_000 - ((index * 37) % 60) * 60_000).toISOString(),
    actor,
    ...rest,
    ...(actor.kind === 'system' ? {} : { ip: ips[slot], location: places[slot], userAgent: actor.kind === 'api-key' ? 'northwind-cli/4.2.0' : agents[slot] }),
  }
})
