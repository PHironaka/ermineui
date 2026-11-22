/** A step of the space scale (n × --er-space-unit), the grid gutter, or the space above and below a page section. */
export type Space = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 8 | 10 | 12 | 16 | 20 | 24 | 'gutter' | 'section'

/** The container widths at which a grid item can change: sm 30rem, md 48rem, lg 64rem, xl 80rem (of the grid, not the screen). */
export const BREAKPOINTS = ['sm', 'md', 'lg', 'xl'] as const
export type Breakpoint = (typeof BREAKPOINTS)[number]

/** One value, or a value per breakpoint. Each applies from its breakpoint up, until a bigger one says otherwise. */
export type Responsive<T> = T | ({ base?: T } & { [key in Breakpoint]?: T })

/** The CSS value of a step of the scale. */
export function space(value: Space): string {
  if (value === 0) return '0'
  if (value === 'gutter') return 'var(--er-gutter)'
  if (value === 'section') return 'var(--er-space-section)'
  return `var(--er-space-${value})`
}

/** Spreads a responsive value into one entry per breakpoint it names, base first. */
export function responsive<T>(value: Responsive<T> | undefined): [key: 'base' | Breakpoint, value: T][] {
  if (value === undefined) return []
  if (typeof value !== 'object' || value === null) return [['base', value as T]]
  const record = value as { base?: T } & { [key in Breakpoint]?: T }
  return (['base', ...BREAKPOINTS] as const).flatMap((key) => (record[key] === undefined ? [] : [[key, record[key]!] as ['base' | Breakpoint, T]]))
}
