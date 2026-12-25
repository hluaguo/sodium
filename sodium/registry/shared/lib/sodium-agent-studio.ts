import type { DesignPin, DesignPreviewProps } from "./sodium-design-preview"
import type { ExecutionRun } from "./sodium-execution-inspector"
import { fleetColumns, type FleetTask, type FleetTaskColumn } from "./sodium-fleet-board"
import { afterCommit, flipKeyed, flipPresence } from "./sodium-flip"
import type { GitCommit } from "./sodium-git-graph"
import type { ContextSegment } from "./sodium-context-usage-meter"
import { diffStats, type DiffDecisions, type DiffFile, type DiffHunk } from "./sodium-diff-review"
import type { PlanStep, PlanStepStatus } from "./sodium-plan"

export type AgentStudioSpace = { id: string; name: string; monogram: string }
export type AgentStudioProject = { id: string; name: string; spaceId: string }
export type AgentStudioScope = FleetTask["environment"]
export type AgentStudioComposer = {
  model: string
  effort: "quick" | "balanced" | "deep"
  mode: "goal" | "plan"
  permissions: "approval" | "auto" | "full"
}
export type AgentStudioSettings = {
  preventSleep: boolean
  responseStyle: "Pragmatic" | "Concise" | "Detailed"
  notifications: boolean
  doubleSidebar: boolean
  baseBranch: string
  autoReview: boolean
  branchOnDetach: boolean
  isolateThreads: boolean
  autoRoute: boolean
  runtime: AgentStudioScope
}
export type AgentStudioServer = {
  name: string
  transport: "stdio" | "http"
  profile: string
  enabled: boolean
}
export type AgentStudioSkill = {
  name: string
  scope: "Project" | "Global"
  description: string
  enabled: boolean
}
export type AgentStudioSchedule = {
  name: string
  projectId: string
  cadence: string
  prompt: string
}
export type AgentStudioAutomation = AgentStudioSchedule & {
  id: string
  enabled: boolean
  lastRun: string
  status: "running" | "complete" | "error" | "pending"
}

export type AgentStudioStep = PlanStep & {
  committed?: boolean
  tool?: { name: string; detail: string; output?: string; duration?: string }
  change?: Omit<DiffHunk, "id"> & { path: string }
}

export type AgentStudioContext = {
  id: string
  name: string
} & (
  | { kind: "pin"; pin: DesignPin }
  | { kind: "review"; note: string; scope: ReviewScope; files: readonly DiffFile[]; branch: string }
)
export type AgentStudioWorker = {
  title: string
  provider: string
  model: string
  branch: string
  seconds: number
  summary: string
}
export type AgentStudioTurn = {
  workers?: readonly AgentStudioWorker[]
  context?: readonly AgentStudioContext[]
  id: string
  prompt: string
  reply: string
  reasoning?: string
  elapsed?: number
  steps: readonly AgentStudioStep[]
  approval?: string
  model?: string
  planFirst?: boolean
}

export type AgentStudioThread = {
  id: string
  projectId: string
  title: string
  updated: string
  branch: string
  scope: AgentStudioScope
  issue?: string
  pullRequest?: string
  column?: FleetTaskColumn
  worktree?: string
  activity?: { phase: StudioPhase; label: string; worker?: AgentStudioWorker }
  agent?: Pick<FleetTask, "provider" | "model" | "checksPassed" | "checksTotal" | "elapsed">
  commits?: readonly GitCommit[]
  trace?: ExecutionRun & { turnId?: string }
  devLog?: string
  terminal?: string
  capacity: number
  segments: readonly ContextSegment[]
  turns: readonly AgentStudioTurn[]
  decisions: DiffDecisions
}

export type AgentStudioProps = {
  headingLevel?: 1 | 2 | 3
  spaces: readonly AgentStudioSpace[]
  activeSpaceId: string
  onSpaceChange: (id: string) => void
  projects: readonly AgentStudioProject[]
  settings: AgentStudioSettings
  onSettingsChange: (next: AgentStudioSettings) => void
  onWorktreeAction: (id: string, action: "handoff" | "cleanup") => void
  servers: readonly AgentStudioServer[]
  onServerChange: (name: string, enabled: boolean) => void
  skills: readonly AgentStudioSkill[]
  onSkillChange: (name: string, enabled: boolean) => void
  environment: string
  automations: readonly AgentStudioAutomation[]
  onAutomationChange: (id: string, enabled: boolean) => void
  onRunAutomation: (id: string) => void
  onNewAutomation: (schedule: AgentStudioSchedule) => void
  models: { value: string; label: string; description: string; mark?: string; disabled?: boolean }[]
  composer: AgentStudioComposer
  onComposerChange: (next: AgentStudioComposer) => void
  preview: Pick<DesignPreviewProps, "url" | "elements" | "defaultViewport" | "defaultTheme">
  starters: readonly { prompt: string; mode: AgentStudioComposer["mode"] }[]
  onOpenPR: (id: string) => void
  onCommit: (id: string, hunkIds: readonly string[]) => void
  threads: readonly AgentStudioThread[]
  activeThreadId: string
  onThreadChange: (id: string) => void
  onNewThread: (projectId: string) => void
  onCreateTask: (projectId: string, title: string) => void
  onMoveTask: (id: string, column: FleetTaskColumn) => void
  onScopeChange: (id: string, scope: AgentStudioScope) => void
  onDecisionsChange: (id: string, decisions: DiffDecisions) => void
  onSubmit: (
    id: string,
    text: string,
    options: AgentStudioComposer & { scope: AgentStudioScope; context: readonly AgentStudioContext[] },
  ) => void
}

export const studioViews = ["Threads", "Fleet", "Automations", "Skills", "Settings"] as const
export const studioTabs = ["General", "Git", "Worktrees", "MCP", "Skills", "Environments"] as const
export const studioPanes = ["diff", "preview", "git", "trace"] as const
export type StudioPhase = "thinking" | "searching" | "writing" | "verifying"

export function studioLabel(value: string) {
  return value[0].toUpperCase() + value.slice(1)
}

export type StudioView = (typeof studioViews)[number]
export type StudioTab = (typeof studioTabs)[number]
export const studioFilters = {
  Automations: ["All", "Active", "Paused"],
  Skills: ["All", "Project", "Global"],
} as const
export const studioRuntimes = [
  { value: "local", label: "Local" },
  { value: "worktree", label: "Worktree" },
  { value: "remote", label: "Remote" },
] as const
export const studioEfforts = [
  { value: "quick", label: "Low" },
  { value: "balanced", label: "Medium" },
  { value: "deep", label: "High" },
] as const
export const studioModes = [
  { value: "goal", label: "Goal" },
  { value: "plan", label: "Plan" },
] as const
export const studioPermissions = [
  { value: "approval", label: "Approval" },
  { value: "auto", label: "Auto" },
  { value: "full", label: "Full access" },
] as const

export function studioWorkspace(
  props: Pick<AgentStudioProps, "spaces" | "projects" | "threads" | "activeSpaceId" | "activeThreadId">,
) {
  const space = props.spaces.find((item) => item.id === props.activeSpaceId) ?? props.spaces[0]
  const projects = props.projects.filter((project) => project.spaceId === space?.id)
  const ids = new Set(projects.map((project) => project.id))
  const threads = props.threads.filter((thread) => ids.has(thread.projectId))
  const thread = threads.find((item) => item.id === props.activeThreadId) ?? threads[0]
  const project = projects.find((item) => item.id === thread?.projectId)
  return { space, projects, threads, thread, project }
}

export function keptHunks(thread: AgentStudioThread) {
  return thread.turns.flatMap((turn) =>
    turn.steps
      .filter((step) => step.change && !step.committed && thread.decisions[step.id] === "kept")
      .map((step) => step.id),
  )
}

export type ReviewScope = "last" | "all"

export function studioFiles(turns: readonly AgentStudioTurn[], scope: ReviewScope = "all") {
  const files = new Map<string, DiffFile>()
  for (const turn of scope === "last" ? turns.slice(-1) : turns) {
    for (const step of turn.steps) {
      if (!step.change || step.committed) continue
      const { path, ...hunk } = step.change
      const file: DiffFile = files.get(path) ?? { path, hunks: [] }
      file.hunks.push({ ...hunk, id: step.id })
      files.set(path, file)
    }
  }
  return [...files.values()]
}

export function studioRun(steps: readonly AgentStudioStep[], decisions: DiffDecisions) {
  const pending: string[] = []
  const paths = new Set<string>()
  let committed = 0
  let kept = 0
  let discarded = 0
  const plan = steps.map((step) => {
    if (!step.change) return step
    let status: PlanStepStatus = "pending"
    if (step.committed) {
      status = "complete"
      committed++
    } else if (decisions[step.id] === "kept") {
      status = "complete"
      kept++
    } else if (decisions[step.id] === "discarded") {
      status = "skipped"
      discarded++
    } else {
      pending.push(step.id)
      paths.add(step.change.path)
    }
    return { ...step, status }
  })
  const receipt = [committed && `${committed} committed`, kept && `${kept} kept`, discarded && `${discarded} discarded`]
    .filter(Boolean)
    .join(" · ")
  return { plan, pending, paths: [...paths], receipt }
}

export function reviewTurn(decisions: DiffDecisions, pending: string[], approved: boolean) {
  const next = { ...decisions }
  for (const id of pending) next[id] = approved ? "kept" : "discarded"
  return next
}

export function reviewTrace(thread: AgentStudioThread, approved: boolean) {
  const { trace, turns, decisions } = thread
  if (!trace?.reviewSpan) return
  const turn = trace.turnId === undefined ? turns.at(-1) : turns.find((item) => item.id === trace.turnId)
  if (!turn) return
  const { pending } = studioRun(turn.steps, decisions)
  if (pending.length) return reviewTurn(decisions, pending, approved)
}

function threadStatus(turns: readonly AgentStudioTurn[], decisions: DiffDecisions, pending: number) {
  if (!turns.length) return "pending"
  const steps = turns.flatMap((turn) => (turn.planFirst ? [] : turn.steps))
  const has = (status: PlanStepStatus) => steps.some((step) => !step.change && (step.status ?? "pending") === status)
  if (has("error")) return "error"
  if (has("running")) return "running"
  if (pending || turns.at(-1)?.planFirst) return "waiting"
  if (has("pending")) return "pending"
  if (steps.some((step) => step.committed)) return "complete"
  if (has("skipped") || steps.some((step) => step.change && decisions[step.id] === "discarded")) return "skipped"
  return "complete"
}

export function threadSummary(thread: AgentStudioThread, scope: ReviewScope = "all") {
  const turns = scope === "last" ? thread.turns.slice(-1) : thread.turns
  const stats = diffStats(studioFiles(turns), thread.decisions)
  if (scope === "all" && thread.column) {
    const column = fleetColumns[thread.column]
    return { ...stats, status: column.glyph, label: column.label }
  }
  const status = threadStatus(turns, thread.decisions, stats.pending)
  const labels = {
    error: "Failed",
    running: "Running",
    waiting: stats.pending ? `${stats.pending} pending` : "Plan ready",
    pending: turns.length ? "Queued" : "Draft",
    skipped: "Steps skipped",
    complete:
      !stats.changed && turns.some((turn) => turn.steps.some((step) => step.committed)) ? "Committed" : "Complete",
  }
  return { ...stats, status, label: labels[status] } as const
}

const studioColumns = {
  pending: "queued",
  running: "running",
  waiting: "review",
  error: "review",
  skipped: "done",
  complete: "done",
} as const

function pendingApproval(thread: AgentStudioThread) {
  const request = thread.turns.find((turn) =>
    turn.steps.some((step) => step.change && !step.committed && !thread.decisions[step.id]),
  )
  return request && (request.approval || "Apply changes")
}

export function studioNeedsYou(threads: readonly AgentStudioThread[]) {
  return threads.flatMap((thread) => {
    const approval = pendingApproval(thread)
    const waitingForPlan = thread.turns.at(-1)?.planFirst && (!thread.column || thread.column === "review")
    if (!approval && !waitingForPlan) return []
    const { id, projectId, title, updated } = thread
    return [
      {
        id,
        thread,
        projectId,
        title,
        reason: approval ? "approval" : "input",
        detail: approval ?? "Review proposed plan",
        updated,
      } as const,
    ]
  })
}

export function studioFleet(threads: readonly AgentStudioThread[]): FleetTask[] {
  return threads.flatMap((thread): FleetTask[] => {
    const last = thread.turns.at(-1)
    if (!thread.agent || (!last && !thread.column)) return []
    const stats = threadSummary(thread)
    const approval = pendingApproval(thread)
    return [
      {
        ...thread.agent,
        id: thread.id,
        title: thread.title,
        branch: thread.branch,
        worktree: thread.worktree ?? thread.branch,
        environment: thread.scope,
        column: thread.column ?? (approval ? "review" : studioColumns[stats.status]),
        tokens: thread.segments.reduce((total, segment) => total + segment.tokens, 0),
        additions: stats.additions,
        deletions: stats.deletions,
        summary: last?.reply ?? thread.title,
        pendingApproval: approval,
      },
    ]
  })
}

export function approveStudioTask(thread: AgentStudioThread) {
  const pending = thread.turns.flatMap((turn) => studioRun(turn.steps, thread.decisions).pending)
  return reviewTurn(thread.decisions, pending, true)
}

export function studioStatus(thread: AgentStudioThread, stats = threadSummary(thread)) {
  if (thread.column && thread.column !== "done") return stats.label
  if (thread.pullRequest && !stats.changed) return "PR open"
  if (stats.label === "Committed") return "Ready to PR"
  if (stats.pending) return "In review"
  if (!thread.column && thread.turns.at(-1)?.planFirst) return "Planning"
  if (keptHunks(thread).length) return "Ready to commit"
  return stats.label
}

export function studioActivity(thread: AgentStudioThread, summary = threadSummary(thread)) {
  const activity = thread.column ? undefined : thread.activity
  if (!activity && summary.status !== "running") return
  const seconds = activity?.worker?.seconds ?? thread.agent?.elapsed
  return {
    source: activity ?? thread.turns.at(-1) ?? thread,
    phase: activity?.phase ?? "thinking",
    label: activity?.label ?? thread.turns.at(-1)?.steps.find((step) => step.status === "running")?.title,
    worker: activity?.worker,
    elapsed: typeof seconds === "number" ? seconds : 0,
  }
}

export type StudioActivity = NonNullable<ReturnType<typeof studioActivity>>

export function studioClock() {
  const seconds = new WeakMap<StudioActivity["source"], number>()
  function read({ source, elapsed }: StudioActivity) {
    return Math.max(seconds.get(source) ?? 0, elapsed)
  }
  function watch(activity: StudioActivity, update: (value: number) => void) {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)")
    let frame = 0
    let last = 0
    const tick = (now: number) => {
      const delta = Math.floor((now - last) / 1000)
      if (delta > 0) {
        last += delta * 1000
        const next = read(activity) + delta
        seconds.set(activity.source, next)
        update(next)
      }
      frame = requestAnimationFrame(tick)
    }
    const sync = () => {
      cancelAnimationFrame(frame)
      if (reduced.matches || document.hidden) return
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
    update(read(activity))
    reduced.addEventListener("change", sync)
    document.addEventListener("visibilitychange", sync)
    sync()
    return () => {
      cancelAnimationFrame(frame)
      reduced.removeEventListener("change", sync)
      document.removeEventListener("visibilitychange", sync)
    }
  }
  return { read, watch }
}

const focusTargets = {
  composer: '[data-sd-composer-box] [data-slot="textarea"]',
  approval: '[data-sd-agent-request]:has([data-slot="approval-request"][data-decision="pending"])',
  automation: '[data-sd-agent-form] [data-slot="input"]',
  create: "[data-sd-agent-page-heading] button",
  toggle: '[data-sd-agent-anchor="toggle"]',
  drawer: "[data-sd-agent-drawer-close]",
}

export function focusStudio(root: HTMLElement, target: keyof typeof focusTargets) {
  const previous = document.activeElement
  requestAnimationFrame(() => {
    if (document.activeElement !== previous && document.activeElement !== document.body) return
    const element = root.querySelector<HTMLElement>(focusTargets[target])
    element?.focus({ preventScroll: true })
    if (target === "approval" && element) {
      requestAnimationFrame(() => {
        if (document.activeElement === element) element.scrollIntoView({ block: "nearest", behavior: "instant" })
      })
    }
  })
}

export function updateStudioQueue(root: HTMLElement, change: () => void) {
  const sidebar = root.querySelector<HTMLElement>("[data-sd-agent-sidebar]")
  if (!sidebar || root.ownerDocument.defaultView?.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    change()
    return
  }
  flipKeyed(root, "[data-sd-agent-projects]", "data-sd-agent-projects", () =>
    flipPresence(sidebar, "[data-sd-agent-need]", "data-sd-agent-need", () => {
      change()
      return true
    }),
  )
}

export type StudioPaneState = "open" | "closing" | "closed"
export type StudioLayout = "phone" | "compact" | "wide"
type StudioPanes = { sidebar?: StudioPaneState; workbench?: StudioPaneState }

const studioLayout = (width: number): StudioLayout => (width < 640 ? "phone" : width < 960 ? "compact" : "wide")

export function watchStudioLayout(root: HTMLElement, change: (layout: StudioLayout, panes: StudioPanes) => void) {
  let current: StudioLayout = "wide"
  const measure = (width: number) => {
    const next = studioLayout(width)
    if (!width || next === current) return
    const panes: StudioPanes = {}
    if (next === "phone") panes.sidebar = "closed"
    else if (current === "phone") panes.sidebar = "open"
    if (next === "wide") panes.workbench = "open"
    else if (current === "wide") panes.workbench = "closed"
    current = next
    change(next, panes)
  }
  const observer = new ResizeObserver(([entry]) => measure(entry.contentRect.width))
  observer.observe(root)
  measure(root.clientWidth)
  return () => observer.disconnect()
}

export function toggleStudioPane(
  root: HTMLElement,
  pane: "sidebar" | "review" | "terminal",
  state: StudioPaneState,
  set: (next: StudioPaneState | ((current: StudioPaneState) => StudioPaneState)) => void,
) {
  const element = root.querySelector<HTMLElement>(`[data-sd-agent-${pane}]`)
  const opening = state !== "open"
  if (root.ownerDocument.defaultView?.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    set(opening ? "open" : "closed")
    return
  }
  if (!opening && element) {
    if (pane === "terminal") element.style.setProperty("--terminal-y", `${element.offsetTop}px`)
    afterCommit(element, { attributes: true, attributeFilter: ["inert"] }, () => {
      const transitions = element.getAnimations().map((animation) => animation.finished)
      void Promise.allSettled(transitions).then(() => {
        if (element.inert) set((current) => (current === "closing" ? "closed" : current))
      })
    })
  }
  root
    .querySelector('[data-sd-conversation-content] > [data-slot="thinking-indicator"]')
    ?.setAttribute("data-sd-agent-anchor", "activity")
  const viewport = root.querySelector<HTMLElement>("[data-pinned] > [data-sd-conversation-viewport]")
  if (viewport) {
    afterCommit(root, { attributes: true, attributeFilter: ["inert"], childList: true, subtree: true }, () => {
      viewport.scrollTop = viewport.scrollHeight
    })
  }
  flipKeyed(
    root,
    "[data-sd-agent-anchor]",
    "data-sd-agent-anchor",
    () => {
      set(opening ? "open" : element ? "closing" : "closed")
      return true
    },
    { attributes: ["inert"] },
  )
}

export const studioIcons = {
  mark: "M13 3H4.75a1.75 1.75 0 0 0 0 3.5H10m3 0h.01M3 13h8.25a1.75 1.75 0 0 0 0-3.5H6",
  Fleet: "M2 2h4.5v4.5H2zM9.5 2H14v4.5H9.5zM2 9.5h4.5V14H2zM9.5 9.5H14V14H9.5z",
  pull: "M3 6v4m0-4a2 2 0 1 0 0-4 2 2 0 1 0 0 4Zm0 8a2 2 0 1 0 0-4 2 2 0 1 0 0 4Zm10 0a2 2 0 1 0 0-4 2 2 0 1 0 0 4Zm0-4V5q0-1-1-1H8m2-2L8 4l2 2",
  Threads:
    "M3 2.5h10a1.5 1.5 0 0 1 1.5 1.5v6a1.5 1.5 0 0 1-1.5 1.5H7l-4 2.5v-2.5A1.5 1.5 0 0 1 1.5 10V4A1.5 1.5 0 0 1 3 2.5ZM5 6h6M5 8.5h3",
  Automations: "M2.5 4.5A6.25 6.25 0 1 1 2 10M1.5 1.5v3.5H5M8 4.75V8l2.5 1.5",
  Skills: "m6 2 1.5 4.5L12 8l-4.5 1.5L6 14l-1.5-4.5L1 8l3.5-1.5ZM12.5 1.5v3m-1.5-1.5h3m-1.5 8v3m-1.5-1.5h3",
  Settings:
    "m6.5 1.5-.4 1.6-1.4.8-1.6-.5-1.5 2.5L3 7.1v1.8l-1.4 1.2 1.5 2.5 1.6-.5 1.4.8.4 1.6h3l.4-1.6 1.4-.8 1.6.5 1.5-2.5L13 8.9V7.1l1.4-1.2-1.5-2.5-1.6.5-1.4-.8-.4-1.6ZM10.25 8a2.25 2.25 0 1 0-4.5 0 2.25 2.25 0 1 0 4.5 0Z",
  General:
    "M2 4h3m3 0h6M2 12h6m3 0h3M8 4a1.5 1.5 0 1 0-3 0 1.5 1.5 0 1 0 3 0ZM11 12a1.5 1.5 0 1 0-3 0 1.5 1.5 0 1 0 3 0Z",
  Git: "M1.5 8H5m6 0h3.5M11 8a3 3 0 1 0-6 0 3 3 0 1 0 6 0Z",
  Worktrees: "M4 2v8m0 0a2 2 0 1 1 0 4 2 2 0 0 1 0-4Zm8-8a2 2 0 1 1 0 4 2 2 0 0 1 0-4Zm0 4c0 4-6 2-7 5",
  scope: "M6 2h4v4H6zM1.5 10h4v4h-4zM10.5 10h4v4h-4zM8 6v2M3.5 10V8h9v2",
  shield: "M8 1.5 13.5 4v3c0 3.5-2.25 6-5.5 7.5C4.75 13 2.5 10.5 2.5 7V4Z",
  enter: "M13.5 3v5a2 2 0 0 1-2 2h-9m3-3-3 3 3 3",
  MCP: "m2 8 5.5-5.5a2.12 2.12 0 0 1 3 3L5 11m.5-3 4-4m-3 7 5-5a2.12 2.12 0 0 1 3 3L10 13.5 8.5 12",
  Environments: "M2 3h12v8H2zM5 14h6M8 11v3",
  terminal:
    "M3 2.5h10a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5H3A1.5 1.5 0 0 1 1.5 12V4A1.5 1.5 0 0 1 3 2.5ZM4.5 6l2 2-2 2m4 0h3",
  play: "M4 2.5 13 8l-9 5.5Z",
  add: "M2.5 8h11M8 2.5v11",
  sidebar:
    "M3 2.5h10a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5H3A1.5 1.5 0 0 1 1.5 12V4A1.5 1.5 0 0 1 3 2.5ZM6 3v10",
  compose: "M8 2.5H4A1.5 1.5 0 0 0 2.5 4v8A1.5 1.5 0 0 0 4 13.5h8a1.5 1.5 0 0 0 1.5-1.5V8M12.5 1.5l2 2-7 7H5.5v-2Z",
  folder: "M1.5 4A1.5 1.5 0 0 1 3 2.5h3L8 5h5a1.5 1.5 0 0 1 1.5 1.5V12a1.5 1.5 0 0 1-1.5 1.5H3A1.5 1.5 0 0 1 1.5 12Z",
  diff: "M2 5h6M5 2v6m3 3h6",
  close: "M4 4l8 8M12 4l-8 8",
}
