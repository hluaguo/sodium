import { toCsv } from "./sodium-csv"

export type AuditCategory = "members" | "keys" | "settings" | "billing"
export type AuditFilter = AuditCategory | "all"
/** One field an event changed. A created value has no `before`; a removed one has no `after`. */
export type AuditChange = { field: string; before?: string; after?: string }
export type AuditEvent = {
  id: string
  actor: string
  /** The verb phrase between actor and target, such as "changed the role of". */
  action: string
  target: string
  category: AuditCategory
  /** Display label of the day the event belongs to, such as "Today" or "Dec 6". */
  day: string
  time: string
  ip: string
  changes: AuditChange[]
}

export const auditFilters: { value: AuditFilter; label: string }[] = [
  { value: "all", label: "All actions" },
  { value: "members", label: "Members" },
  { value: "keys", label: "API keys" },
  { value: "settings", label: "Settings" },
  { value: "billing", label: "Billing" },
]

export const auditSentence = (event: AuditEvent) => `${event.actor} ${event.action} ${event.target}`

const searchable = (event: AuditEvent) =>
  [
    auditSentence(event),
    event.ip,
    ...event.changes.flatMap((change) => [change.field, change.before ?? "", change.after ?? ""]),
  ]
    .join(" ")
    .toLowerCase()

/** Events in the category whose text holds every word of the query. */
export function filterAuditEvents(events: readonly AuditEvent[], query: string, filter: AuditFilter) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  return events.filter(
    (event) =>
      (filter === "all" || event.category === filter) && words.every((word) => searchable(event).includes(word)),
  )
}

/** Day labels in the order their first event appears. */
export function auditDays(events: readonly AuditEvent[]) {
  return [...new Set(events.map((event) => event.day))]
}

const changeText = (change: AuditChange) =>
  `${change.field}: ${[change.before, change.after].filter((value) => value !== undefined).join(" → ")}`

export function auditCsv(events: readonly AuditEvent[]) {
  const rows = events.map((event) => [
    event.day,
    event.time,
    event.actor,
    event.action,
    event.target,
    event.category,
    event.ip,
    event.changes.map(changeText).join("; "),
  ])
  return toCsv([["day", "time", "actor", "action", "target", "category", "ip", "changes"], ...rows])
}

export { downloadText } from "./sodium-download-text"

/** 16px line icons per category, drawn with a 1.5px stroke. */
export const auditIcons: Record<AuditCategory, string[]> = {
  members: ["M10.5 5.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z", "M3 13.5c.8-2.4 2.7-3.5 5-3.5s4.2 1.1 5 3.5"],
  keys: [
    "M7.75 11a2.75 2.75 0 1 1-5.5 0 2.75 2.75 0 0 1 5.5 0Z",
    "M6.95 9.05 13 3",
    "m11 5 1.5 1.5",
    "m9.25 6.75 1.25 1.25",
  ],
  settings: [
    "M2.5 5H7m3 0h3.5",
    "M10 5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z",
    "M2.5 11h2m3 0h6",
    "M7.5 11a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z",
  ],
  billing: [
    "M3.5 3.5h9A1.5 1.5 0 0 1 14 5v6a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 2 11V5a1.5 1.5 0 0 1 1.5-1.5Z",
    "M2 6.5h12",
    "M4.5 10h2",
  ],
}
