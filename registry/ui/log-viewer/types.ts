import type { LogLevel } from './ansi'

export interface LogLine {
  text: string
  /** Guessed from the words at the start of the text when left out. */
  level?: LogLevel
  /** When it was written, as an ISO date and time. Shown as a time of day before the text. */
  time?: string
}
