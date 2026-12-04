/** Gantt — tasks as bars along a timeline by day, week or month, grouped under headings, with progress, milestones, arrows for what depends on what, and a line for today. Drag a bar or its ends to reschedule, or use the arrow keys; a task that starts too early is flagged. */
export { default as Gantt } from './Gantt.vue'
export { chartRange, conflicts, daysBetween, moveTask, resizeTask, shiftDate, taskLength } from './schedule'
export type { GanttTask } from './schedule'
