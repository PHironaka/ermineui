/** Audit log — who changed what and when, newest first and grouped by day, with a search, filters by area, person and level, a date range, a panel with each event's details and changes, and a CSV export. Only the rows in view are drawn, so long histories stay fast. */
export { default as AuditLog } from './AuditLog.vue'
export { auditCsv, csvField, dayOf, withDayHeadings } from './audit'
export type { AuditActor, AuditEvent } from './audit'
export { sampleAuditEvents } from './sample-data'
