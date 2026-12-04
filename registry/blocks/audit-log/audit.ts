export interface AuditActor {
  name: string
  email?: string
  avatar?: string
  /** Who or what acted: a person, an API key, or the system itself. */
  kind?: 'user' | 'api-key' | 'system'
}

export interface AuditEvent {
  id: string
  /** When it happened, as an ISO date and time. */
  at: string
  actor: AuditActor
  /** A stable code for the kind of event, such as 'member.removed'. */
  action: string
  /** What area it belongs to, for filtering: Members, Security, Billing… */
  category: string
  /** What happened, in words, starting with a verb: "removed Lena Sørensen from the team". The actor's name is put before it. */
  summary: string
  target?: { type: string; name: string }
  ip?: string
  location?: string
  userAgent?: string
  /** Fields that changed, as [before, after]. */
  changes?: Record<string, [unknown, unknown]>
  /** Anything else worth keeping, shown as JSON. */
  metadata?: Record<string, unknown>
  /** Marks events that deserve a second look, such as a failed sign-in. */
  severity?: 'info' | 'warning' | 'critical'
}

/** One field of a CSV file: quoted when it holds a comma, quote or line break, with quotes doubled. Formulas are defused for spreadsheets. */
export function csvField(value: unknown): string {
  let text = value === undefined || value === null ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value)
  // A cell starting with = + - or @ runs as a formula in Excel and Sheets: a leading quote keeps it as text.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

/** The events as CSV, one row each, with a heading row. Lines end in CRLF, as RFC 4180 has it. */
export function auditCsv(events: readonly AuditEvent[]): string {
  const head = ['time', 'actor', 'actor_email', 'action', 'category', 'summary', 'target_type', 'target', 'ip', 'location', 'severity']
  const rows = events.map((event) => [
    event.at,
    event.actor.name,
    event.actor.email,
    event.action,
    event.category,
    `${event.actor.name} ${event.summary}`,
    event.target?.type,
    event.target?.name,
    event.ip,
    event.location,
    event.severity ?? 'info',
  ])
  return [head, ...rows].map((row) => row.map(csvField).join(',')).join('\r\n') + '\r\n'
}

/** The day an event falls on, as 'YYYY-MM-DD', in the given time zone. */
export function dayOf(at: string, timeZone = 'UTC'): string {
  // en-CA writes dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(at))
}

/** Events newest first, with a heading row before the first event of each day, ready for a flat list. */
export function withDayHeadings(events: readonly AuditEvent[], timeZone = 'UTC'): ({ day: string } | { event: AuditEvent })[] {
  const sorted = [...events].sort((a, b) => b.at.localeCompare(a.at))
  const rows: ({ day: string } | { event: AuditEvent })[] = []
  let last = ''
  for (const event of sorted) {
    const day = dayOf(event.at, timeZone)
    if (day !== last) rows.push({ day })
    last = day
    rows.push({ event })
  }
  return rows
}
