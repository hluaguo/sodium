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

const cell = (value: string) => (/[",\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value)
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
  return [["day", "time", "actor", "action", "target", "category", "ip", "changes"], ...rows]
    .map((row) => row.map(cell).join(","))
    .join("\n")
}

export function downloadText(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const link = document.createElement("a")
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const auditEvents: AuditEvent[] = [
  {
    id: "evt_8f2a41",
    actor: "Grace Hopper",
    action: "changed the role of",
    target: "Alan Turing",
    category: "members",
    day: "Today",
    time: "10:42",
    ip: "203.0.113.24",
    changes: [{ field: "Role", before: "Member", after: "Admin" }],
  },
  {
    id: "evt_7c19d3",
    actor: "Ada Lovelace",
    action: "created the API key",
    target: "CI deploys",
    category: "keys",
    day: "Today",
    time: "09:15",
    ip: "198.51.100.7",
    changes: [{ field: "Permission", after: "Read and write" }],
  },
  {
    id: "evt_6b04e8",
    actor: "Alan Turing",
    action: "updated",
    target: "Webhook endpoint",
    category: "settings",
    day: "Today",
    time: "08:03",
    ip: "192.0.2.51",
    changes: [{ field: "URL", before: "https://hooks.example.com/v1", after: "https://hooks.example.com/v2" }],
  },
  {
    id: "evt_5a9f12",
    actor: "Ada Lovelace",
    action: "invited",
    target: "lin@example.com",
    category: "members",
    day: "Yesterday",
    time: "17:20",
    ip: "198.51.100.7",
    changes: [{ field: "Role", after: "Member" }],
  },
  {
    id: "evt_4e3c70",
    actor: "Grace Hopper",
    action: "revoked the API key",
    target: "staging",
    category: "keys",
    day: "Yesterday",
    time: "14:08",
    ip: "203.0.113.24",
    changes: [{ field: "Status", before: "Active", after: "Revoked" }],
  },
  {
    id: "evt_3d8b25",
    actor: "Katherine Johnson",
    action: "changed",
    target: "Billing email",
    category: "billing",
    day: "Yesterday",
    time: "11:46",
    ip: "192.0.2.18",
    changes: [{ field: "Email", before: "billing@example.com", after: "finance@example.com" }],
  },
  {
    id: "evt_2c6a94",
    actor: "Ada Lovelace",
    action: "removed",
    target: "Edsger Dijkstra",
    category: "members",
    day: "Dec 6",
    time: "16:30",
    ip: "198.51.100.7",
    changes: [{ field: "Role", before: "Viewer" }],
  },
  {
    id: "evt_1b5e07",
    actor: "Ada Lovelace",
    action: "required",
    target: "Two-factor authentication",
    category: "settings",
    day: "Dec 6",
    time: "09:02",
    ip: "198.51.100.7",
    changes: [{ field: "Required for", before: "Admins", after: "Everyone" }],
  },
  {
    id: "evt_0a4d66",
    actor: "Grace Hopper",
    action: "upgraded the plan to",
    target: "Team",
    category: "billing",
    day: "Dec 6",
    time: "08:55",
    ip: "203.0.113.24",
    changes: [
      { field: "Plan", before: "Starter", after: "Team" },
      { field: "Seats", before: "5", after: "8" },
    ],
  },
]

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
