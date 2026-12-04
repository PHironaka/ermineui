/** A run of text with one look, from a line with ANSI colour codes in it. */
export interface AnsiSegment {
  text: string
  /** One of the eight terminal colours; bright ones map to the same name. */
  color?: AnsiColor
  bold?: boolean
  dim?: boolean
  italic?: boolean
  underline?: boolean
}

export type AnsiColor = 'black' | 'red' | 'green' | 'yellow' | 'blue' | 'magenta' | 'cyan' | 'white'

const COLORS: AnsiColor[] = ['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white']
// Any escape sequence: colour codes (ESC [ … m) are read, the rest (cursor moves, titles) dropped.
const ESCAPES = /\x1b\[([0-9;]*)([A-Za-z])|\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)|\x1b[@-Z\\-_]/g

/**
 * Splits a line into runs by its SGR codes: the eight colours and their bright forms, bold, dim,
 * italic and underline, and the codes that switch each off. Background colours and 256-colour or
 * true-colour codes are read past but not shown, since they would fight the theme's own colours.
 */
export function parseAnsi(line: string): AnsiSegment[] {
  const segments: AnsiSegment[] = []
  let style: Omit<AnsiSegment, 'text'> = {}
  let last = 0
  const push = (text: string) => {
    if (!text) return
    const previous = segments[segments.length - 1]
    if (previous && sameStyle(previous, style)) previous.text += text
    else segments.push({ text, ...style })
  }
  for (const match of line.matchAll(ESCAPES)) {
    push(line.slice(last, match.index))
    last = match.index! + match[0].length
    if (match[2] !== 'm') continue
    const codes = (match[1] || '0').split(';').map((code) => Number(code || 0))
    for (let index = 0; index < codes.length; index++) {
      const code = codes[index]!
      if (code === 0) style = {}
      else if (code === 1) style = { ...style, bold: true }
      else if (code === 2) style = { ...style, dim: true }
      else if (code === 3) style = { ...style, italic: true }
      else if (code === 4) style = { ...style, underline: true }
      else if (code === 22) style = { ...style, bold: undefined, dim: undefined }
      else if (code === 23) style = { ...style, italic: undefined }
      else if (code === 24) style = { ...style, underline: undefined }
      else if ((code >= 30 && code <= 37) || (code >= 90 && code <= 97)) style = { ...style, color: COLORS[code % 10] }
      else if (code === 39) style = { ...style, color: undefined }
      // 38;5;n and 38;2;r;g;b (and 48 for backgrounds) carry their numbers after them: skip those.
      else if (code === 38 || code === 48) index += codes[index + 1] === 5 ? 2 : codes[index + 1] === 2 ? 4 : 0
    }
  }
  push(line.slice(last))
  return segments.map((segment) => Object.fromEntries(Object.entries(segment).filter(([, value]) => value !== undefined)) as AnsiSegment)
}

const sameStyle = (a: Omit<AnsiSegment, 'text'>, b: Omit<AnsiSegment, 'text'>) =>
  a.color === b.color && !!a.bold === !!b.bold && !!a.dim === !!b.dim && !!a.italic === !!b.italic && !!a.underline === !!b.underline

/** The line with every escape sequence taken out: what is searched and copied. */
export function stripAnsi(line: string): string {
  return line.replace(ESCAPES, '')
}

export type LogLevel = 'error' | 'warn' | 'info' | 'debug'

/** A level guessed from the words near the start of a line ("ERROR", "[warn]", "level=debug"), or undefined. */
export function guessLevel(line: string): LogLevel | undefined {
  const head = stripAnsi(line).slice(0, 80)
  if (/\b(error|err|fatal|panic|critical)\b/i.test(head)) return 'error'
  if (/\b(warn|warning)\b/i.test(head)) return 'warn'
  if (/\b(debug|trace|verbose)\b/i.test(head)) return 'debug'
  if (/\b(info|notice)\b/i.test(head)) return 'info'
  return undefined
}
