import { afterCommit, flipKeyed } from "./sodium-flip"

export type FleetTaskColumn = "queued" | "running" | "review" | "done"

export const fleetColumns = {
  queued: { label: "Queued", glyph: "pending" },
  running: { label: "Running", glyph: "running" },
  review: { label: "Review", glyph: "waiting" },
  done: { label: "Done", glyph: "complete" },
} as const

export const fleetColumnOrder = Object.keys(fleetColumns) as FleetTaskColumn[]

export const fleetActions = {
  queued: { label: "Start", target: "running" },
  running: { label: "Review", target: "review" },
  review: { label: "Approve", target: "done" },
  done: { label: "Reopen", target: "queued" },
} as const

export type FleetTask = {
  id: string
  title: string
  column: FleetTaskColumn
  provider: string
  model: string
  branch: string
  worktree: string
  environment: "local" | "worktree" | "remote"
  elapsed: number | string
  tokens: number
  additions: number
  deletions: number
  checksPassed: number
  checksTotal: number
  summary: string
  pendingApproval?: string
}

export type FleetEnvironmentFilter = "all" | FleetTask["environment"]

export type FleetBoardProps = {
  tasks: readonly FleetTask[]
  activeTaskId?: string | null
  onOpenTask?: (id: string) => void
  onMoveTask?: (id: string, column: FleetTaskColumn) => void
  onApproveTask?: (id: string) => void
  onCreateTask?: (title: string) => void
  headingLevel?: 2 | 3 | 4
  compact?: boolean
  embedded?: boolean
}

export function fleetSummary(tasks: readonly FleetTask[]) {
  const totals = { queued: 0, running: 0, review: 0, done: 0, totalTokens: 0 }
  for (const task of tasks) {
    totals[task.column]++
    totals.totalTokens += task.tokens
  }
  return totals
}

export function filterFleetTasks(
  tasks: readonly FleetTask[],
  { query, environment }: { query: string; environment: FleetEnvironmentFilter },
) {
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean)
  return tasks.filter((task) => {
    if (environment !== "all" && task.environment !== environment) return false
    if (!terms.length) return true
    const text = [task.title, task.provider, task.model, task.branch, task.worktree].join(" ").toLowerCase()
    return terms.every((term) => text.includes(term))
  })
}

export function groupFleetTasks(tasks: readonly FleetTask[]) {
  const groups: Record<FleetTaskColumn, FleetTask[]> = { queued: [], running: [], review: [], done: [] }
  for (const task of tasks) groups[task.column].push(task)
  return groups
}

export function fleetLabels(tasks: readonly FleetTask[]) {
  const counts = new Map<string, number>()
  for (const { title } of tasks) counts.set(title, (counts.get(title) ?? 0) + 1)
  return new Map(tasks.map(({ id, title }) => [id, counts.get(title)! > 1 ? `${title} (${id})` : title]))
}

export function adjacentFleetColumns(column: FleetTaskColumn) {
  const index = fleetColumnOrder.indexOf(column)
  return fleetColumnOrder.filter((_, i) => Math.abs(i - index) === 1)
}

const compactTokens = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 })

export function formatTokens(count: number) {
  return compactTokens.format(Number.isFinite(count) ? Math.max(0, Math.trunc(count)) : 0).replace("K", "k")
}

export function formatFleetElapsed(elapsed: FleetTask["elapsed"]) {
  if (typeof elapsed === "string") return elapsed
  const seconds = Math.max(0, Math.floor(elapsed))
  return seconds < 60 ? seconds + "s" : Math.floor(seconds / 60) + "m " + String(seconds % 60).padStart(2, "0") + "s"
}

export function updateFleet(root: HTMLElement | null, update: () => void, focus?: string) {
  if (root && focus) {
    const active = root.ownerDocument.activeElement
    afterCommit(root, { childList: true, subtree: true }, () => {
      const doc = root.ownerDocument
      if (doc.activeElement === active || doc.activeElement === doc.body)
        root.querySelector<HTMLElement>(focus)?.focus()
    })
  }
  flipKeyed(root, '[data-slot="fleet-board-card"]', "data-id", () => {
    update()
    return true
  })
}

export function moveFleetTask(
  root: HTMLElement | null,
  props: FleetBoardProps,
  task: FleetTask,
  column: FleetTaskColumn,
) {
  if (task.column === column) return
  const focus = root?.contains(root.ownerDocument.activeElement)
    ? `[data-id="${CSS.escape(task.id)}"] [data-fleet-action]`
    : undefined
  updateFleet(
    root,
    () => {
      if (column === "done" && (task.column === "review" || task.pendingApproval) && props.onApproveTask)
        props.onApproveTask(task.id)
      else props.onMoveTask?.(task.id, column)
    },
    focus,
  )
}
