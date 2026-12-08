/** Framework-independent model for the Inbox Triage block. */

export type InboxPriority = "urgent" | "high" | "normal" | "low"
export type InboxFilter = "open" | "priority" | "done" | "all"
export type InboxCompleteReason = "complete" | "reopen"

/** Something meaningful a person can do from the preview, such as "Approve refund". */
export type InboxAction = {
  id: string
  label: string
  /** `"danger"` for destructive work. */
  tone?: "default" | "danger"
  /** Also mark the message done once the action resolves. */
  completes?: boolean
}

export type InboxItem = {
  id: string
  /** Who sent or raised it. */
  from: string
  /** Sender image URL; initials show until it loads. */
  avatar?: string
  subject: string
  /** One line shown in the list. Falls back to the start of `body`. */
  snippet?: string
  /** Full text for the preview, as one string or paragraphs. */
  body?: string | string[]
  /** ISO string, timestamp or Date. */
  receivedAt: string | number | Date
  /** Defaults to `"normal"`. */
  priority?: InboxPriority
  /** Initial completion when `completed` isn't controlled. */
  done?: boolean
  tags?: string[]
  /** Shown in the preview; the first is primary. */
  actions?: InboxAction[]
}

export type InboxCompleteDetails = { ids: string[]; reason: InboxCompleteReason }

export type InboxTriageProps = {
  items: InboxItem[]
  /** Heading and accessible name. Defaults to "Inbox". */
  label?: string
  /** Done message ids. Pass it to control completion; otherwise each item's `done` seeds it. */
  completed?: string[]
  onCompletedChange?: (completed: string[], details: InboxCompleteDetails) => void
  /** The message in the preview. */
  active?: string | null
  defaultActive?: string | null
  onActiveChange?: (active: string | null) => void
  /** Checked message ids for bulk work. */
  selected?: string[]
  defaultSelected?: string[]
  onSelectedChange?: (selected: string[]) => void
  filter?: InboxFilter
  /** Defaults to `"open"`. */
  defaultFilter?: InboxFilter
  onFilterChange?: (filter: InboxFilter) => void
  /** Runs a preview action. Return a Promise to keep its button pending. */
  onAction?: (item: InboxItem, action: InboxAction) => unknown
  /** `"priority"` (default) puts urgent work first, then newest; `"none"` keeps the given order. */
  sort?: "priority" | "none"
  /** Reference time for relative timestamps. Pass it for stable server rendering. */
  now?: string | number | Date
  locale?: string
}

export const inboxFilters: { value: InboxFilter; label: string }[] = [
  { value: "open", label: "Open" },
  { value: "priority", label: "Priority" },
  { value: "done", label: "Done" },
  { value: "all", label: "All" },
]

export const inboxPriorityLabel: Record<InboxPriority, string> = {
  urgent: "Urgent",
  high: "High priority",
  normal: "Normal priority",
  low: "Low priority",
}

const rank: Record<InboxPriority, number> = { urgent: 0, high: 1, normal: 2, low: 3 }

export const inboxPriority = (item: InboxItem): InboxPriority => item.priority ?? "normal"
const time = (value: InboxItem["receivedAt"]) => new Date(value).getTime() || 0

/** Seeded completion: controlled ids win, then local overrides, then each item's `done`. */
export function inboxCompleted(
  items: InboxItem[],
  controlled: string[] | undefined,
  overrides: Record<string, boolean>,
) {
  if (controlled) return new Set(controlled)
  return new Set(items.filter((item) => overrides[item.id] ?? !!item.done).map((item) => item.id))
}

export function inboxSort(items: InboxItem[], sort: "priority" | "none" = "priority") {
  if (sort === "none") return items.slice()
  return items
    .slice()
    .sort((a, b) => rank[inboxPriority(a)] - rank[inboxPriority(b)] || time(b.receivedAt) - time(a.receivedAt))
}

export function inboxMatches(item: InboxItem, filter: InboxFilter, done: Set<string>, query: string) {
  const isDone = done.has(item.id)
  if (filter === "open" && isDone) return false
  if (filter === "done" && !isDone) return false
  if (filter === "priority" && (isDone || rank[inboxPriority(item)] > 1)) return false
  const q = query.trim().toLowerCase()
  if (!q) return true
  return [item.from, item.subject, item.snippet ?? "", ...(item.tags ?? [])].some((text) =>
    text.toLowerCase().includes(q),
  )
}

export function inboxCounts(items: InboxItem[], done: Set<string>, query: string): Record<InboxFilter, number> {
  const counts = { open: 0, priority: 0, done: 0, all: 0 }
  for (const filter of Object.keys(counts) as InboxFilter[])
    counts[filter] = items.filter((item) => inboxMatches(item, filter, done, query)).length
  return counts
}

export function inboxParagraphs(item: InboxItem) {
  if (Array.isArray(item.body)) return item.body
  return (item.body ?? item.snippet ?? "").split(/\n{2,}/).filter(Boolean)
}

export function inboxSnippet(item: InboxItem) {
  return item.snippet ?? inboxParagraphs(item)[0] ?? ""
}

/** After items leave the view, the message to show next: the one that took its place, else the one before. */
export function inboxNextActive(before: string[], after: string[], active: string | null) {
  if (active && after.includes(active)) return active
  const visible = new Set(after)
  const index = active ? before.indexOf(active) : -1
  for (let i = index + 1; i < before.length; i++) if (visible.has(before[i])) return before[i]
  for (let i = Math.min(index, before.length) - 1; i >= 0; i--) if (visible.has(before[i])) return before[i]
  return after[0] ?? null
}

export function inboxInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("")
}

/** Short list time (14:05, Tue, 4 Dec) and a full one for the preview and screen readers. */
export function inboxTime(value: InboxItem["receivedAt"], now?: string | number | Date, locale?: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return { short: "", long: "", iso: "" }
  const ref = now === undefined ? new Date() : new Date(now)
  const day = (d: Date) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000)
  const age = day(ref) - day(date)
  const format = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, options).format(date)
  const short =
    age === 0
      ? format({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      : age > 0 && age < 7
        ? format({ weekday: "short" })
        : format({ day: "numeric", month: "short" })
  const long = format({
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  })
  return { short, long, iso: date.toISOString() }
}

/** Arrow, Home and End movement between the list's open buttons; returns the button to focus. */
export function inboxListKey(event: KeyboardEvent, list: HTMLElement | undefined | null) {
  if (!list || event.altKey || event.ctrlKey || event.metaKey) return null
  const current = (event.target as HTMLElement | null)?.closest?.("[data-sd-inbox-open]")
  if (!current) return null
  const buttons = Array.from(list.querySelectorAll<HTMLElement>("[data-sd-inbox-open]"))
  const index = buttons.indexOf(current as HTMLElement)
  const next = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: buttons.length - 1 }[event.key]
  return next === undefined ? null : (buttons[Math.max(0, Math.min(buttons.length - 1, next))] ?? null)
}
