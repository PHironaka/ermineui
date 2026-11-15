export interface CalendarEvent {
  id: string
  title: string
  /** First day, as 'YYYY-MM-DD'. */
  start: string
  /** Last day, as 'YYYY-MM-DD'. Leave out for a one-day event. */
  end?: string
  /** Which chart colour (1 to 8) marks it. Keep the same number for the same kind of event. */
  color?: number
  /**
   * Start time on the first day, as 'HH:MM' (24-hour). Leave out for an all-day event. The week view
   * places a timed one-day event by its times; one that runs over several days goes in the all-day row.
   */
  startTime?: string
  /** End time, as 'HH:MM'. Defaults to an hour after the start. */
  endTime?: string
}

export type EventCalendarView = 'month' | 'week'
