export interface TeamRole {
  value: string
  label: string
  /** What the role can do, shown under the role picker. */
  description?: string
}

export interface TeamMember {
  id: string
  name: string
  email: string
  /** A `value` from the roles. The `owner` role cannot be changed or removed here. */
  role: string
  /** Picture URL; initials are shown without one. */
  avatar?: string
}

export interface TeamInvite {
  email: string
  role: string
  /** When it was sent, as 'YYYY-MM-DD'. */
  sent: string
}

export const sampleRoles: TeamRole[] = [
  { value: 'owner', label: 'Owner', description: 'Everything, including billing and deleting the team.' },
  { value: 'admin', label: 'Admin', description: 'Manage members, settings and every project.' },
  { value: 'member', label: 'Member', description: 'Create and deploy projects.' },
  { value: 'viewer', label: 'Viewer', description: 'See projects and logs, change nothing.' },
]

export const sampleMembers: TeamMember[] = [
  { id: 'u1', name: 'Ada Brennan', email: 'ada@northwind.example', role: 'owner' },
  { id: 'u2', name: 'Cyrus Adeyemi', email: 'cyrus@northwind.example', role: 'admin' },
  { id: 'u3', name: 'Farah Qureshi', email: 'farah@northwind.example', role: 'member' },
  { id: 'u4', name: 'Jonah Pike', email: 'jonah@northwind.example', role: 'member' },
  { id: 'u5', name: 'Lena Sørensen', email: 'lena@northwind.example', role: 'viewer' },
]

export const sampleInvites: TeamInvite[] = [{ email: 'gus@northwind.example', role: 'member', sent: '2026-11-10' }]
