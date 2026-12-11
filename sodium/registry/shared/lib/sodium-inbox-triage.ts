export type InboxPriority = "urgent" | "high" | "normal" | "low"
export type InboxFilter = "open" | "priority" | "done" | "all"
export type InboxCompleteReason = "complete" | "reopen"

export type InboxAction = {
  id: string
  label: string
  tone?: "default" | "danger"
  completes?: boolean
}

export type InboxItem = {
  id: string
  from: string
  avatar?: string
  subject: string
  snippet?: string
  body?: string | string[]
  receivedAt: string | number | Date
  priority?: InboxPriority
  done?: boolean
  tags?: string[]
  actions?: InboxAction[]
}

export type InboxCompleteDetails = { ids: string[]; reason: InboxCompleteReason }

export type InboxTriageProps = {
  items: InboxItem[]
  label?: string
  completed?: string[]
  onCompletedChange?: (completed: string[], details: InboxCompleteDetails) => void
  active?: string | null
  defaultActive?: string | null
  onActiveChange?: (active: string | null) => void
  selected?: string[]
  defaultSelected?: string[]
  onSelectedChange?: (selected: string[]) => void
  filter?: InboxFilter
  defaultFilter?: InboxFilter
  onFilterChange?: (filter: InboxFilter) => void
  onAction?: (item: InboxItem, action: InboxAction) => unknown
  sort?: "priority" | "none"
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
  return items.toSorted(
    (a, b) => rank[inboxPriority(a)] - rank[inboxPriority(b)] || time(b.receivedAt) - time(a.receivedAt),
  )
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

export function inboxListKey(event: KeyboardEvent, list: HTMLElement | undefined | null) {
  if (!list || event.altKey || event.ctrlKey || event.metaKey) return null
  const current = (event.target as HTMLElement | null)?.closest?.("[data-sd-inbox-open]")
  if (!current) return null
  const buttons = Array.from(list.querySelectorAll<HTMLElement>("[data-sd-inbox-open]"))
  const index = buttons.indexOf(current as HTMLElement)
  const next = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: buttons.length - 1 }[event.key]
  return next === undefined ? null : (buttons[Math.max(0, Math.min(buttons.length - 1, next))] ?? null)
}
