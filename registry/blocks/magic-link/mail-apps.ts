/**
 * A link to the web inbox for addresses at the big mail providers, so "Open Gmail" can sit beside the
 * message. Returns undefined for any other domain: a company's own mail has no address we could know.
 */
export function inboxFor(email: string): { name: string; href: string } | undefined {
  const domain = email.split('@')[1]?.toLowerCase().trim() ?? ''
  if (['gmail.com', 'googlemail.com'].includes(domain)) return { name: 'Gmail', href: 'https://mail.google.com/mail/u/0/#search/in%3Aanywhere+newer_than%3A1h' }
  if (['outlook.com', 'hotmail.com', 'live.com', 'msn.com'].includes(domain) || /^(outlook|hotmail|live)\.[a-z.]+$/.test(domain)) return { name: 'Outlook', href: 'https://outlook.live.com/mail/' }
  if (/^yahoo\.[a-z.]+$/.test(domain) || domain === 'ymail.com') return { name: 'Yahoo Mail', href: 'https://mail.yahoo.com/' }
  if (['icloud.com', 'me.com', 'mac.com'].includes(domain)) return { name: 'iCloud Mail', href: 'https://www.icloud.com/mail' }
  if (['proton.me', 'protonmail.com', 'pm.me'].includes(domain)) return { name: 'Proton Mail', href: 'https://mail.proton.me/' }
  return undefined
}

/** An address shortened for showing on screen: "ada@northwind.example" becomes "a••@northwind.example". */
export function maskEmail(email: string): string {
  const [name = '', domain = ''] = email.split('@')
  if (!domain) return email
  return `${name.slice(0, 1)}${'•'.repeat(Math.max(2, Math.min(name.length - 1, 6)))}@${domain}`
}
