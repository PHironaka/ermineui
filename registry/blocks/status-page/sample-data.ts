export type ServiceState = 'operational' | 'degraded' | 'outage' | 'maintenance'

export interface StatusDay {
  /** As 'YYYY-MM-DD'. */
  date: string
  /** The worst state that day. Leave out for a day with no data yet. */
  state?: ServiceState
  /** Minutes the service was down or degraded. */
  downtime?: number
}

export interface StatusService {
  id: string
  name: string
  state: ServiceState
  /** Oldest first; usually the last 90 days. */
  history: StatusDay[]
}

export interface IncidentUpdate {
  /** When it was posted, as an ISO date and time. */
  at: string
  state: 'investigating' | 'identified' | 'monitoring' | 'resolved'
  message: string
}

export interface StatusIncident {
  id: string
  title: string
  /** Newest first. */
  updates: IncidentUpdate[]
  /** ids of the services it touched. */
  services?: string[]
}

/** Ninety days ending on `end`, all clear except the given days ago (0 is `end`). */
export function sampleHistory(end: string, bad: Record<number, [ServiceState, number]> = {}): StatusDay[] {
  const last = new Date(`${end}T00:00Z`).getTime()
  return Array.from({ length: 90 }, (_, index) => {
    const ago = 89 - index
    const date = new Date(last - ago * 86_400_000).toISOString().slice(0, 10)
    const [state, downtime] = bad[ago] ?? ['operational', 0]
    return { date, state, downtime }
  })
}

export function sampleServices(end: string): StatusService[] {
  return [
    { id: 'api', name: 'API', state: 'operational', history: sampleHistory(end, { 12: ['degraded', 38], 47: ['outage', 22] }) },
    { id: 'dashboard', name: 'Dashboard', state: 'operational', history: sampleHistory(end, { 12: ['degraded', 38] }) },
    { id: 'builds', name: 'Builds', state: 'degraded', history: sampleHistory(end, { 0: ['degraded', 54], 30: ['maintenance', 60] }) },
    { id: 'edge', name: 'Edge network', state: 'operational', history: sampleHistory(end) },
  ]
}

export const sampleIncidents: StatusIncident[] = [
  {
    id: 'i3',
    title: 'Builds are slow to start',
    services: ['builds'],
    updates: [
      { at: '2026-11-14T15:40:00Z', state: 'monitoring', message: 'Extra build machines are running and the queue is shrinking. We are watching it.' },
      { at: '2026-11-14T14:55:00Z', state: 'identified', message: 'A region ran out of build machines after a provider limit was reached.' },
      { at: '2026-11-14T14:20:00Z', state: 'investigating', message: 'Builds are waiting up to ten minutes to start. We are looking into it.' },
    ],
  },
  {
    id: 'i2',
    title: 'Errors in the dashboard and API',
    services: ['api', 'dashboard'],
    updates: [
      { at: '2026-11-02T10:12:00Z', state: 'resolved', message: 'A bad configuration change was rolled back and errors are back to normal.' },
      { at: '2026-11-02T09:34:00Z', state: 'investigating', message: 'Some requests are failing with server errors.' },
    ],
  },
]
