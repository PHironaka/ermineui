export interface Stat {
  value: number
  /** Written before the number, such as "$". */
  prefix?: string
  /** Written after it, such as "%" or "M". */
  suffix?: string
  /** Digits after the decimal point. */
  decimals?: number
  label: string
  description?: string
}

export const sampleStats: Stat[] = [
  { value: 99.99, suffix: '%', decimals: 2, label: 'Uptime over the last year' },
  { value: 42, suffix: 'M', label: 'Deploys a month' },
  { value: 120, label: 'Edge locations' },
  { value: 4, suffix: ' min', label: 'Median time to first reply' },
]
