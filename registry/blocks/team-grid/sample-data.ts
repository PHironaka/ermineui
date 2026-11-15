export interface TeamPerson {
  name: string
  role: string
  /** Picture URL; initials are shown without one. */
  avatar?: string
  bio?: string
  links?: { label: string; href: string }[]
}

export const sampleTeam: TeamPerson[] = [
  { name: 'Ada Brennan', role: 'Co-founder, CEO', bio: 'Ran platform teams for a decade before starting Northwind.', links: [{ label: 'Website', href: '#' }] },
  { name: 'Cyrus Adeyemi', role: 'Co-founder, CTO', bio: 'Builds the deploy engine, and still reviews most of it.', links: [{ label: 'GitHub', href: '#' }] },
  { name: 'Farah Qureshi', role: 'Head of design', bio: 'Makes the hard parts of hosting feel obvious.' },
  { name: 'Jonah Pike', role: 'Support lead', bio: 'Answers most first replies within four minutes.' },
]
