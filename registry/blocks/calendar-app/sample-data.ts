import { addDays } from '../../ui/calendar'
import type { CalendarEvent } from '../../ui/event-calendar'

export interface CalendarSource {
  id: string
  name: string
  /** Which chart colour (1 to 8) its events use. */
  color: number
}

export interface CalendarAppEvent extends Omit<CalendarEvent, 'color'> {
  /** The `id` of the calendar it belongs to; its colour comes from there. */
  calendar: string
  location?: string
  notes?: string
}

export const sampleCalendars: CalendarSource[] = [
  { id: 'work', name: 'Work', color: 1 },
  { id: 'releases', name: 'Releases', color: 3 },
  { id: 'personal', name: 'Personal', color: 2 },
]

/** A spread of events around `date` (any day, as 'YYYY-MM-DD'), so the sample always has something to show. */
export function sampleCalendarEvents(date: string): CalendarAppEvent[] {
  const monday = addDays(date, -((new Date(`${date}T00:00Z`).getUTCDay() + 6) % 7))
  const day = (offset: number) => addDays(monday, offset)
  return [
    { id: 'c1', title: 'Stand-up', calendar: 'work', start: day(0), startTime: '09:30', endTime: '09:45', location: 'Video call' },
    { id: 'c2', title: 'Design review', calendar: 'work', start: day(0), startTime: '11:00', endTime: '12:00', location: 'Room 3', notes: 'Checkout redesign, round two.' },
    { id: 'c3', title: 'Release 4.2', calendar: 'releases', start: day(1), notes: 'Freeze at noon the day before.' },
    { id: 'c4', title: 'Customer call: Contoso', calendar: 'work', start: day(2), startTime: '14:00', endTime: '15:00', location: 'Video call' },
    { id: 'c5', title: 'Dentist', calendar: 'personal', start: day(2), startTime: '08:00', endTime: '08:45' },
    { id: 'c6', title: 'Planning', calendar: 'work', start: day(3), startTime: '10:00', endTime: '11:30', location: 'Room 1' },
    { id: 'c7', title: 'Climbing', calendar: 'personal', start: day(3), startTime: '18:00', endTime: '19:30' },
    { id: 'c8', title: 'Conference', calendar: 'work', start: day(8), end: day(10), location: 'Lisbon' },
    { id: 'c9', title: 'Release 4.3', calendar: 'releases', start: day(15) },
  ]
}
