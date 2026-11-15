export interface SlotDay {
  /** As 'YYYY-MM-DD'. */
  date: string
  /** Free start times on that day, as 'HH:MM' (24-hour). An empty list shows the day as full. */
  times: string[]
}
