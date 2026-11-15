export interface ApiKey {
  id: string
  name: string
  /** The start and end of the key, safe to show: "nw_live_…7f3a". Never the whole secret. */
  hint: string
  /** A `value` from the scopes. */
  scope: string
  /** As 'YYYY-MM-DD'. */
  created: string
  /** As 'YYYY-MM-DD'; leave out for a key never used. */
  lastUsed?: string
  /** As 'YYYY-MM-DD'; leave out for a key that does not expire. */
  expires?: string
}

/** What the form asks the server to create. */
export interface ApiKeyRequest {
  name: string
  scope: string
  /** Days until it expires, or 0 for never. */
  expiresIn: number
}

/** A key just created, with the secret to show this one time. */
export interface NewApiKey {
  name: string
  secret: string
}

export interface ApiKeyOption {
  value: string
  label: string
}

export const sampleScopes: ApiKeyOption[] = [
  { value: 'read', label: 'Read only' },
  { value: 'write', label: 'Read and write' },
  { value: 'admin', label: 'Full access' },
]

export const sampleExpiries = [
  { days: 30, label: '30 days' },
  { days: 90, label: '90 days' },
  { days: 365, label: '1 year' },
  { days: 0, label: 'Never' },
]

export const sampleKeys: ApiKey[] = [
  { id: 'k1', name: 'Production deploys', hint: 'nw_live_…7f3a', scope: 'write', created: '2026-03-02', lastUsed: '2026-11-13', expires: '2027-03-02' },
  { id: 'k2', name: 'Status dashboard', hint: 'nw_live_…c019', scope: 'read', created: '2026-06-18', lastUsed: '2026-11-01' },
  { id: 'k3', name: 'Old CI runner', hint: 'nw_live_…42be', scope: 'admin', created: '2025-09-30' },
]
