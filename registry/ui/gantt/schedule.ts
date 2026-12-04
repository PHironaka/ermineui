/** One piece of work on the chart. Dates are 'YYYY-MM-DD', and both ends are included: a task from the 1st to the 1st takes one day. */
export interface GanttTask {
  id: string
  name: string
  start: string
  end: string
  /** How much is done, from 0 to 1. Drawn as a darker part of the bar. */
  progress?: number
  /** Ids of tasks that must finish before this one starts. Drawn as arrows. */
  dependsOn?: string[]
  /** A single day that marks a point, such as a launch, drawn as a diamond. Its `end` is ignored. */
  milestone?: boolean
  /** Rows with the same group sit under one heading. */
  group?: string
}

const DAY = 86_400_000
const time = (date: string) => Date.parse(`${date}T00:00:00Z`)
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10)

export function shiftDate(date: string, days: number): string {
  return iso(time(date) + days * DAY)
}

/** Whole days from `from` to `to`: 0 for the same day, negative when `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  return Math.round((time(to) - time(from)) / DAY)
}

/** The last day of a task, which for a milestone is its start. */
export const lastDay = (task: GanttTask) => (task.milestone ? task.start : task.end < task.start ? task.start : task.end)

/** First and last day the chart shows: every task, plus `padding` days either side. */
export function chartRange(tasks: readonly GanttTask[], padding = 3): { start: string; end: string; days: number } {
  if (!tasks.length) return { start: '', end: '', days: 0 }
  let first = tasks[0]!.start
  let last = lastDay(tasks[0]!)
  for (const task of tasks) {
    if (task.start < first) first = task.start
    if (lastDay(task) > last) last = lastDay(task)
  }
  const start = shiftDate(first, -padding)
  const end = shiftDate(last, padding)
  return { start, end, days: daysBetween(start, end) + 1 }
}

/** Moves a task by whole days, keeping its length. */
export function moveTask(task: GanttTask, days: number): GanttTask {
  return { ...task, start: shiftDate(task.start, days), end: shiftDate(lastDay(task), days) }
}

/** Moves one end of a task by whole days. A task never gets shorter than one day, and a milestone only moves. */
export function resizeTask(task: GanttTask, edge: 'start' | 'end', days: number): GanttTask {
  if (task.milestone) return moveTask(task, days)
  if (edge === 'start') {
    const start = shiftDate(task.start, days)
    return { ...task, start: start > task.end ? task.end : start }
  }
  const end = shiftDate(task.end, days)
  return { ...task, end: end < task.start ? task.start : end }
}

/** For each task that starts on or before the last day of something it depends on, the names of those tasks. */
export function conflicts(tasks: readonly GanttTask[]): Map<string, string[]> {
  const byId = new Map(tasks.map((task) => [task.id, task]))
  const result = new Map<string, string[]>()
  for (const task of tasks) {
    const late = (task.dependsOn ?? [])
      .map((id) => byId.get(id))
      .filter((before): before is GanttTask => !!before && task.start <= lastDay(before))
      .map((before) => before.name)
    if (late.length) result.set(task.id, late)
  }
  return result
}

/** Days in the task, both ends included. */
export const taskLength = (task: GanttTask) => daysBetween(task.start, lastDay(task)) + 1
