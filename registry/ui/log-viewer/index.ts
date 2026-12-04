/** Log viewer — a long, growing log that stays on the newest line until you scroll up, with ANSI colours, a search that steps through matches, a filter for warnings and errors, and a copy button. Only the lines in view are drawn. */
export { default as LogViewer } from './LogViewer.vue'
export type { LogLine } from './types'
export { guessLevel, parseAnsi, stripAnsi } from './ansi'
export type { AnsiColor, AnsiSegment, LogLevel } from './ansi'
