import { createWorkflowRun, type Step } from "../registry/shared/lib/sodium-workflow-editor.ts"
import { createVoiceSession } from "../registry/shared/lib/sodium-voice-session.ts"
import { compileDistribution, digest } from "../scripts/distribution.ts"
import { createCatalog } from "../registry/graph.ts"
import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"
import { test } from "node:test"
import { join, posix } from "node:path"
import { fileURLToPath } from "node:url"
import {
  uiItems,
  showcaseItems,
  dependenciesFor,
  filesFor,
  FRAMEWORK_INFO,
  FRAMEWORKS,
  registry,
  REGISTRY_LAYERS,
  resolveDependencies,
} from "../registry/registry.ts"
import { VARIANTS, variantPath, variantsFor } from "../registry/variants.ts"
import { installPrompt, llmsTxt, registryUrl } from "../registry/agent-docs.ts"
import { SODIUM_TOKENS } from "../registry/tokens.ts"

import { packBento, type BentoItemSpec } from "../registry/shared/lib/sodium-bento.ts"
import { planQuote } from "../registry/shared/lib/sodium-subscription-plans.ts"
import { diffWords } from "../registry/shared/lib/sodium-artifact-review.ts"
import { researchBrief, findingSupported } from "../registry/shared/lib/sodium-research-workbench.ts"
import { filterCommits, layoutGitGraph, type GitCommit } from "../registry/shared/lib/sodium-git-graph.ts"
import { toCsv } from "../registry/shared/lib/sodium-csv.ts"
import {
  designPin,
  formatDesignPin,
  initialSelection,
  previewLabel,
  type DesignPin,
  type DesignPreviewProps,
} from "../registry/shared/lib/sodium-design-preview.ts"
import {
  formatTraceTime,
  inspectTrace,
  laneMetrics,
  layoutTraceLanes,
  runStatuses,
  summarizeTrace,
  traceDetail,
  type ExecutionRun,
  type TraceSpan,
} from "../registry/shared/lib/sodium-execution-inspector.ts"
import { contextUsage } from "../registry/shared/lib/sodium-context-usage-meter.ts"
import {
  adjacentFleetColumns,
  filterFleetTasks,
  fleetColumns,
  formatFleetElapsed,
  groupFleetTasks,
  fleetLabels,
  fleetSummary,
  formatTokens,
  type FleetTask,
} from "../registry/shared/lib/sodium-fleet-board.ts"
import {
  keptHunks,
  reviewTrace,
  reviewTurn,
  studioFleet,
  studioNeedsYou,
  approveStudioTask,
  studioStatus,
  studioWorkspace,
  studioFiles,
  studioRun,
  threadSummary,
  type AgentStudioThread,
  type AgentStudioStep,
} from "../registry/shared/lib/sodium-agent-studio.ts"
import { mosaicGrid, mosaicStatus } from "../registry/shared/lib/sodium-mosaic-reveal.ts"
import {
  allPrompts,
  cleanPromptDraft,
  filterPrompts,
  groupPrompts,
  promptCategories,
  promptCategoryValue,
} from "../registry/shared/lib/sodium-prompt-library.ts"
import {
  feedbackVoteLabel,
  feedbackVotes,
  rankFeedback,
  formatFeedbackVotes,
} from "../registry/shared/lib/sodium-feedback-roadmap.ts"

import { createPendingAction } from "../registry/shared/lib/sodium-pending-action.ts"

const root = fileURLToPath(new URL("..", import.meta.url))
const source = (path: string) => readFileSync(join(root, "registry", path), "utf8")
const output = process.env.SODIUM_REGISTRY_DIR ?? join(root, "dist")
const publicFile = (path: string) => readFileSync(join(output, path), "utf8")
const json = (path: string) => JSON.parse(publicFile(path))

const unique = (values: string[], what: string) =>
  assert.equal(new Set(values).size, values.length, `Duplicate ${what}`)

test("CSV exports preserve delimiters, quotes and line breaks inside cells", () => {
  assert.equal(
    toCsv([
      ["model", "tokens"],
      ['Atlas, "Pro"', 42],
      ["a\rb\nc", 0],
    ]),
    'model,tokens\n"Atlas, ""Pro""",42\n"a\rb\nc",0',
  )
  assert.equal(toCsv([]), "")
})

const history: GitCommit[] = (
  [
    { id: "work", message: "Preview drafts", parents: ["draft"], refs: [{ kind: "worktree", name: "wt/studio" }] },
    { id: "merge", message: "Merge palette", parents: ["trunk", "theme"], refs: [{ kind: "branch", name: "dev" }] },
    { id: "theme", message: "Export colors", parents: ["trunk"], refs: [{ kind: "branch", name: "feat/theme" }] },
    { id: "trunk", message: "Fix labels", parents: ["base"] },
    { id: "draft", message: "Save drafts", parents: ["base"] },
    { id: "base", message: "Release palette", parents: ["outside"], refs: [{ kind: "branch", name: "main" }] },
  ] satisfies Pick<GitCommit, "id" | "message" | "parents" | "refs">[]
).map((commit) => ({ ...commit, shortSha: commit.id + "123", author: "Ada", time: "1h ago", files: [] }))

test("git-graph keeps the shorter merge inside a live worktree without crossing its track", () => {
  const graph = layoutGitGraph(history)
  assert.equal(graph.laneCount, 3)
  assert.deepEqual(
    graph.rows.map(({ lane, activeLanes }) => [lane, activeLanes]),
    [
      [2, []],
      [0, [2]],
      [1, [0, 2]],
      [0, [2]],
      [2, [0]],
      [0, []],
    ],
  )
  assert.deepEqual(
    graph.edges.filter((edge) => edge.kind !== "straight"),
    [
      { fromRow: 1, fromLane: 0, toRow: 2, toLane: 1, kind: "merge" },
      { fromRow: 2, fromLane: 1, toRow: 3, toLane: 0, kind: "fork" },
      { fromRow: 4, fromLane: 2, toRow: 5, toLane: 0, kind: "fork" },
    ],
  )
  assert.deepEqual(
    graph.edges.filter((edge) => edge.fromLane === 2 && edge.kind === "straight"),
    [0, 1, 2, 3].map((fromRow) => ({ fromRow, fromLane: 2, toRow: fromRow + 1, toLane: 2, kind: "straight" })),
  )
  assert.deepEqual(layoutGitGraph(history), graph)
  assert.deepEqual(layoutGitGraph([]), { rows: [], edges: [], laneCount: 0 })
})

test("git-graph reuses a closed branch lane and omits hidden side paths in the main scope", () => {
  const commits = [
    { ...history[1], id: "new", parents: ["merge", "side"] },
    { ...history[2], id: "side", parents: ["base"] },
    ...history.slice(1, 4),
    history[5],
  ]
  const main = layoutGitGraph(filterCommits(commits, { scope: "main" }))
  assert.equal(main.laneCount, 1)
  assert.equal(main.edges.length, 3)
  const sequential = layoutGitGraph(
    commits.map((commit) => (commit.id === "side" ? { ...commit, parents: ["merge"] } : commit)),
  )
  assert.equal(sequential.laneCount, 2)
  assert.deepEqual(
    sequential.rows.map((row) => row.lane),
    [0, 1, 0, 1, 0, 0],
  )
})

test("git-graph filters first-parent lines and reconnects matches across hidden merges without mutating commits", () => {
  const ids = (commits: readonly GitCommit[]) => commits.map((commit) => commit.id)
  assert.deepEqual(ids(filterCommits(history, { scope: "main" })), ["merge", "trunk", "base"])
  assert.deepEqual(ids(filterCommits(history, { scope: "feature" })), ["theme"])
  const drafts = filterCommits(history, { scope: "worktrees" })
  assert.deepEqual(ids(drafts), ["work", "draft"])
  assert.equal(layoutGitGraph(drafts).laneCount, 1)
  assert.deepEqual(ids(filterCommits(history, { query: "  ADA feat/THEME " })), ["theme"])
  assert.deepEqual(ids(filterCommits(history, { query: "base123" })), ["base"])
  assert.deepEqual(ids(filterCommits(history, { query: "ada", scope: "feature" })), ["theme"])
  assert.deepEqual(filterCommits(history, { query: "unknown" }), [])
  const palette = filterCommits(history, { query: "palette" })
  assert.deepEqual(
    palette.map((commit) => commit.parents),
    [["base"], []],
  )
  assert.deepEqual(layoutGitGraph(palette).edges, [{ fromRow: 0, fromLane: 0, toRow: 1, toLane: 0, kind: "straight" }])
  assert.deepEqual(history[1].parents, ["trunk", "theme"])
})

test("Agent Studio queues the first actionable turn per thread in workspace order", () => {
  const change = (id: string) => ({ id, title: id, change: { path: "notes.md", lines: [] } })
  const first = { id: "first", prompt: "Edit", reply: "Edited", approval: "Apply edit", steps: [change("edit")] }
  const next = { id: "next", prompt: "Extend", reply: "Extended", steps: [change("extend"), change("finish")] }
  const thread: AgentStudioThread = {
    id: "notes",
    title: "Review notes",
    projectId: "docs",
    updated: "2h",
    scope: "local",
    branch: "main",
    capacity: 64000,
    segments: [],
    turns: [first, next],
    decisions: { extend: "kept" },
  }
  const other = { ...thread, id: "other", updated: "1m", decisions: { edit: "discarded" as const } }
  const approved = { ...thread, id: "approved", decisions: approveStudioTask(thread) }
  const committed = { ...thread, turns: [{ ...first, steps: [{ ...change("edit"), committed: true }] }] }
  const queue = studioNeedsYou([thread, approved, other])
  assert.deepEqual(queue, [
    {
      id: "notes",
      thread,
      projectId: "docs",
      title: thread.title,
      reason: "approval",
      detail: "Apply edit",
      updated: "2h",
    },
    {
      id: "other",
      thread: other,
      projectId: "docs",
      title: other.title,
      reason: "approval",
      detail: "Apply changes",
      updated: "1m",
    },
  ])
  const denied = { ...thread, decisions: reviewTurn(thread.decisions, ["edit", "finish"], false) }
  assert.deepEqual(studioNeedsYou([approved, denied, committed, { ...thread, turns: [] }]), [])
  const plan = { ...first, planFirst: true, steps: [] }
  const proposed = { ...thread, turns: [plan] }
  assert.equal(studioNeedsYou([proposed])[0].reason, "input")
  assert.deepEqual(
    studioNeedsYou([
      { ...proposed, column: "done" },
      { ...approved, turns: [plan, next] },
    ]),
    [],
  )
})

test("Agent Studio filters turns without losing decisions or merging repeated file paths across threads", () => {
  const change = (id: string): AgentStudioStep => ({
    id,
    title: id,
    change: { path: "notes.md", lines: [{ type: "add", text: id }] },
  })
  const thread: AgentStudioThread = {
    id: "notes",
    projectId: "docs",
    title: "Review notes",
    updated: "1m",
    scope: "local",
    branch: "main",
    capacity: 64000,
    segments: [],
    decisions: { first: "kept", second: "discarded" },
    turns: [
      { id: "one", prompt: "Start", reply: "Started", steps: [change("first")] },
      { id: "two", prompt: "Extend", reply: "Extended", steps: [change("second"), change("third")] },
    ],
  }
  const workspace = {
    spaces: [
      { id: "one", name: "First", monogram: "F" },
      { id: "two", name: "Second", monogram: "S" },
    ],
    projects: [
      { id: "docs", name: "Docs", spaceId: "one" },
      { id: "lab", name: "Lab", spaceId: "two" },
    ],
    threads: [thread, { ...thread, id: "experiment", projectId: "lab" }],
    activeSpaceId: "two",
    activeThreadId: "notes",
  }
  assert.deepEqual(
    studioWorkspace(workspace).projects.map((project) => project.id),
    ["lab"],
  )
  assert.equal(studioWorkspace(workspace).thread.id, "experiment")
  assert.equal(studioWorkspace({ ...workspace, activeSpaceId: "one" }).thread, thread)
  assert.equal(studioWorkspace({ ...workspace, threads: [] }).thread, undefined)
  const { turns, decisions } = thread
  const trace = { id: "run", title: "Run", reviewSpan: "gate", spans: [span("gate", 0, 100)] }
  const reviewing = { ...thread, trace, decisions: { second: "discarded" as const } }
  assert.deepEqual(reviewTrace(reviewing, true), { second: "discarded", third: "kept" })
  assert.deepEqual(reviewTrace({ ...reviewing, trace: { ...trace, turnId: "one" } }, false), {
    first: "discarded",
    second: "discarded",
  })
  assert.equal(reviewTrace({ ...reviewing, trace: { ...trace, turnId: "missing" } }, true), undefined)
  assert.equal(reviewTrace({ ...thread, trace: { ...trace, turnId: "one" } }, false), undefined)
  const files = studioFiles(turns)
  assert.equal(files.length, 1)
  assert.deepEqual(
    files[0].hunks.map((hunk) => hunk.id),
    ["first", "second", "third"],
  )
  assert.deepEqual(
    studioFiles(turns, "last")[0].hunks.map((hunk) => hunk.id),
    ["second", "third"],
  )
  assert.deepEqual(studioFiles([], "last"), [])
  assert.equal(threadSummary({ ...thread, turns: [] }).status, "pending")
  assert.deepEqual(threadSummary(thread), {
    changed: 1,
    additions: 2,
    deletions: 0,
    pending: 1,
    status: "waiting",
    label: "1 pending",
  })
  const active = { ...thread, agent: { provider: "Pi", model: "V4", elapsed: 12, checksPassed: 9, checksTotal: 10 } }
  assert.deepEqual(studioFleet([thread, { ...active, turns: [] }]), [])
  assert.equal(studioFleet([active])[0].column, "review")
  assert.equal(studioFleet([active])[0].pendingApproval, "Apply changes")
  for (const column of ["queued", "running", "review", "done"] as const) {
    const moved = { ...active, column, worktree: "/workspace/notes" }
    assert.equal(studioFleet([moved])[0].column, column)
    assert.equal(studioFleet([moved])[0].worktree, moved.worktree)
    assert.equal(threadSummary(moved).status, fleetColumns[column].glyph)
    assert.equal(threadSummary(moved).label, fleetColumns[column].label)
    assert.equal(threadSummary(moved, "last").pending, 1)
  }
  const progress = (status: "running" | "pending" | "complete") => ({
    ...active,
    id: status,
    turns: [{ ...turns[0], steps: [{ id: "build", title: "Build", status }] }],
  })
  assert.deepEqual(
    studioFleet([progress("pending"), progress("running"), active, progress("complete")]).map((task) => task.column),
    ["queued", "running", "review", "done"],
  )
  const approved = { ...active, decisions: approveStudioTask(active) }
  assert.equal(studioFleet([approved])[0].column, "done")
  assert.equal(studioFleet([approved])[0].pendingApproval, undefined)
  assert.equal(studioStatus(approved), "Ready to commit")
  assert.deepEqual(approved.decisions, { first: "kept", second: "discarded", third: "kept" })
  const run = studioRun(turns[1].steps, decisions)
  assert.deepEqual(run.pending, ["third"])
  assert.deepEqual(run.paths, ["notes.md"])
  const next = reviewTurn(decisions, run.pending, true)
  assert.deepEqual(next, { first: "kept", second: "discarded", third: "kept" })
  assert.deepEqual(
    studioRun(turns[1].steps, next).plan.map((step) => step.status),
    ["skipped", "complete"],
  )
  assert.equal(threadSummary({ ...thread, decisions: next }).status, "skipped")
  assert.equal(threadSummary({ ...thread, decisions: reviewTurn(decisions, run.pending, false) }).additions, 1)
  assert.equal(threadSummary({ ...thread, id: "other", decisions: {} }).pending, 3)
  assert.equal(threadSummary(thread).pending, 1)
  assert.deepEqual(keptHunks(thread), ["first"])
  const committed = { ...turns[0], steps: [{ ...turns[0].steps[0], committed: true }] }
  const partial = { ...thread, turns: [committed, turns[1]] }
  assert.deepEqual(keptHunks(partial), [])
  assert.equal(threadSummary(partial).pending, 1)
  assert.equal(threadSummary(partial).additions, 1)
  assert.equal(threadSummary({ ...thread, turns: [committed] }).label, "Committed")
  assert.deepEqual(studioFiles([committed]), [])
  const proposal = {
    ...turns[0],
    planFirst: true,
    steps: [{ id: "plan", title: "Review", status: "pending" as const }],
  }
  assert.equal(threadSummary({ ...thread, turns: [proposal] }).label, "Plan ready")
  assert.equal(threadSummary({ ...thread, turns: [proposal, committed] }).label, "Committed")
  assert.equal(studioRun(committed.steps, {}).receipt, "1 committed")
  for (const status of ["running", "error"] as const) {
    const steps = [...turns[1].steps, { id: "check", title: "Check build", status }]
    assert.equal(threadSummary({ ...thread, turns: [{ ...turns[1], steps }] }).status, status)
  }
})

const previewPin: DesignPin = {
  elementId: "save",
  url: "http://localhost:5173/settings",
  viewport: "mobile",
  theme: "dark",
  slot: "button",
  selector: 'form [data-slot="button"]',
  bounds: { width: 320, height: 44 },
  styles: { font: "500 14px Geist", padding: "0 24px", radius: "12px", contrast: "8.2:1" },
  note: "  Tighten padding to 16px on mobile.  ",
}

test("formatDesignPin includes the source, rendered bounds, tokens and trimmed fix", () => {
  assert.equal(
    formatDesignPin(previewPin),
    [
      "**Design pin** `save`",
      "- Page `http://localhost:5173/settings` (mobile, dark)",
      "- Slot `button`",
      '- Selector `form [data-slot="button"]`',
      "- Bounds 320 × 44 px",
      "- Font `500 14px Geist`",
      "- Padding `0 24px`",
      "- Radius `12px`",
      "- Contrast `8.2:1`",
      "",
      "**Fix** Tighten padding to 16px on mobile.",
    ].join("\n"),
  )
})

test("formatDesignPin protects selector backticks and omits blank notes", () => {
  const context = formatDesignPin({ ...previewPin, selector: '[title="a`b"]', note: "  \n " })
  assert.ok(context.includes('- Selector `` [title="a`b"] ``'))
  assert.ok(context.endsWith("- Contrast `8.2:1`"))
})

test("design-preview pins the first issue and uses measured dimensions without changing the source", () => {
  const { elementId, slot, selector, bounds, styles, url, theme, viewport, note } = previewPin
  const element = { id: elementId, label: "Save", slot, selector, bounds, styles }
  const props: DesignPreviewProps = {
    url,
    elements: [
      { ...element, id: "cancel", label: "Cancel" },
      { ...element, issue: "Increase padding" },
    ],
    defaultTheme: theme,
    defaultViewport: viewport,
  }
  const selection = initialSelection(props)
  assert.deepEqual(designPin(props, { ...selection, note }, new Map()), previewPin)
  const measured = { width: 264, height: 44 }
  assert.deepEqual(designPin(props, selection, new Map([[elementId, measured]]))?.bounds, measured)
  assert.equal(element.bounds.width, 320)
  assert.equal(initialSelection({ ...props, defaultDesignMode: false }).elementId, null)
  assert.equal(designPin({ ...props, elements: [] }, selection, new Map()), null)
  assert.equal(previewLabel(element, props.elements), "Pin Save")
  assert.equal(previewLabel(element, [element, { ...element, id: "retry" }]), "Pin Save (save)")
})

test("trace metrics include nested spans and measure overlapping work once", () => {
  const child = { value: "inner", label: "Inner", start: 200, duration: 50 }
  const parent = { value: "outer", label: "Outer", start: 150, duration: 300, children: [child] }
  assert.deepEqual(summarizeTrace([parent]), { rows: [parent, child], elapsed: 300 })
  assert.deepEqual(summarizeTrace([]), { rows: [], elapsed: 0 })
})

const agents = [
  { id: "lead", label: "Lead", context: "2K", cost: "$0.02" },
  { id: "worker", label: "Worker" },
]

const span = (value: string, start: number, duration: number, rest: Partial<TraceSpan> = {}): TraceSpan => ({
  value,
  label: value,
  start,
  duration,
  ...rest,
})

test("parallel execution lanes share an elapsed axis across nested work and orchestration", () => {
  const spans = [
    span("fork", 100, 100, { lane: "lead", kind: "fork" }),
    span("wait", 200, 300, { lane: "lead", kind: "wait" }),
    span("read", 200, 200, { lane: "worker", children: [span("fetch", 240, 20)] }),
    span("join", 500, 100, { lane: "lead", kind: "join" }),
  ]
  const layout = layoutTraceLanes(spans, agents)
  assert.equal(layout.start, 100)
  assert.equal(layout.elapsed, 500)
  assert.equal(summarizeTrace(spans).elapsed, 500)
  const [lead, worker] = layout.lanes
  assert.equal(lead.context, "2K")
  assert.equal(lead.cost, "$0.02")
  assert.deepEqual(
    lead.tracks.flat().map((item) => item.kind),
    ["fork", "wait", "join"],
  )
  const waiting = lead.tracks.flat().find((item) => item.kind === "wait")!
  const reading = worker.tracks.flat().find((item) => item.span.value === "read")!
  assert.equal(reading.offset, waiting.offset)
  assert.equal(waiting.size, 0.6)
  assert.equal(reading.size, 0.4)
  assert.equal(worker.tracks.length, 2, "overlapping child remains separately selectable")
  assert.ok(worker.tracks.flat().some((item) => item.span.value === "fetch"))
  assert.equal(formatTraceTime(500), "500 ms")
  assert.equal(formatTraceTime(2250), "2.25 s")
})

test("trace filters retain the run clock, inherited agent and review target across nested spans", () => {
  const read = span("read", 8624, 24, {
    category: "tool",
    status: "complete",
    input: '{"path":"src/search.ts"}',
    output: "const result = normalize(query)",
    metadata: [["File", "src/search.ts"]],
  })
  const worker = span("worker", 8200, 34000, {
    category: "subagent",
    status: "running",
    tokens: "7.8K",
    lane: "worker",
    children: [read],
  })
  const gate = span("review", 44200, 4000, { category: "gate", lane: "lead", status: "waiting", kind: "wait" })
  const run: ExecutionRun = {
    id: "run",
    title: "Review changes",
    spans: [span("plan", 200, 8000, { category: "model", lane: "lead" }), worker, gate],
    reviewSpan: gate.value,
    lanes: [agents[0], { ...agents[1], meta: "wt/normalize" }],
  }
  const all = inspectTrace(run, "all")
  assert.deepEqual(all.filters, ["all", "model", "tool", "subagent", "gate"])
  assert.equal(traceDetail(all, "")?.span, gate)
  assert.equal(traceDetail(inspectTrace(run, "all", "failed"), "")?.span.status, "error")
  assert.equal(traceDetail(inspectTrace(run, "all", "complete"), "")?.span.status, "complete")
  assert.equal(gate.status, "waiting")
  assert.equal(traceDetail(all, "worker")?.timingLabel, "+8.0 s → +42.0 s · 34 s")
  assert.equal(all.parallel!.lanes[1].tracks[0][0].span, worker)
  assert.equal(laneMetrics(all.parallel!.lanes[1]), "wt/normalize · 34 s")
  const tools = inspectTrace(run, "tool")
  assert.deepEqual(tools.range, [200, 48200])
  assert.deepEqual(tools.items, [read])
  assert.equal(tools.count, 4)
  assert.equal(tools.review, gate)
  const placement = tools.parallel!.lanes[0].tracks[0][0]
  assert.equal(placement.offset, 8424 / 48000)
  assert.equal(placement.size, 24 / 48000)
  const detail = traceDetail(tools, gate.value)!
  assert.equal(detail.span, read)
  assert.equal(detail.timingLabel, "+8.424 s → +8.448 s · 24 ms")
  assert.deepEqual(detail.payloads, [
    ["Input", read.input],
    ["Output", read.output],
  ])
  assert.deepEqual(detail.properties, [
    ["Agent", "Worker"],
    ["Phase", "Work"],
    ["Starts at", "8.424 s"],
    ["File", "src/search.ts"],
  ])
  assert.deepEqual(inspectTrace(run, "subagent").items[0].children, [])
  assert.deepEqual(worker.children, [read])
  assert.deepEqual(runStatuses.running, { status: "running", label: "Running" })
})

test("uncategorized runs and empty payloads remain inspectable", () => {
  const run = { id: "run", title: "Legacy", spans: [span("work", 10, 50, { output: "" })] }
  const trace = inspectTrace(run, "tool")
  assert.deepEqual(trace.filters, ["all"])
  assert.equal(trace.filter, "all")
  assert.equal(trace.parallel, undefined)
  assert.deepEqual(traceDetail(trace, "")?.payloads, [["Output", ""]])
  assert.equal(traceDetail(inspectTrace({ ...run, spans: [] }, "all"), ""), undefined)
})

test("short or zero-length spans preserve their actual range and have distinct bounded hit targets", () => {
  const spans = [
    span("slow", 0, 1000, { lane: "worker" }),
    span("short", 995, 1, { lane: "worker" }),
    span("event", 1000, 0, { lane: "worker" }),
    span("invalid lane", 20, 40, { lane: "elsewhere" }),
  ]
  const layout = layoutTraceLanes(spans, agents)
  assert.equal(layout.lanes.length, 3)
  assert.equal(layout.lanes[2].label, "Unassigned")
  const worker = layout.lanes[1]
  assert.equal(worker.tracks.length, 3)
  for (const track of worker.tracks) {
    for (let i = 0; i < track.length; i++) {
      const item = track[i]
      assert.ok(item.hitOffset >= 0)
      assert.ok(item.hitSize >= 0.1)
      assert.ok(item.hitOffset + item.hitSize <= 1 + 1e-9)
      assert.ok(item.hitOffset <= item.offset + 1e-9)
      assert.ok(item.offset + item.size <= item.hitOffset + item.hitSize + 1e-9)
      if (i > 0) assert.ok(track[i - 1].hitOffset + track[i - 1].hitSize <= item.hitOffset + 1e-9)
    }
  }
  const mark = worker.tracks.flat().find((item) => item.span.value === "event")!
  assert.equal(mark.offset, 1)
  assert.equal(mark.size, 0)
  assert.equal(mark.hitOffset, 0.9)
  const short = worker.tracks.flat().find((item) => item.span.value === "short")!
  assert.equal(short.size, 0.001)
})

test("empty and zero-duration runs have a finite shared axis", () => {
  const empty = layoutTraceLanes([], agents)
  assert.equal(empty.start, 0)
  assert.equal(empty.elapsed, 0)
  assert.ok(empty.lanes.every((lane) => lane.tracks.length === 0))
  const layout = layoutTraceLanes([span("event", 50, 0)], agents)
  assert.equal(layout.start, 50)
  assert.equal(layout.elapsed, 0)
  const marker = layout.lanes.at(-1)!.tracks[0][0]
  assert.equal(marker.offset, 0)
  assert.equal(marker.size, 0)
  assert.equal(marker.hitSize, 0.1)
})

test("context compaction aligns retained, removed, and new token categories", () => {
  const before = [
    { label: "System", tokens: 12_000 },
    { label: "Messages", tokens: 64_000 },
    { label: "Attachments", tokens: 8_000 },
  ]
  const after = [
    { label: "System", tokens: 12_000 },
    { label: "Messages", tokens: 20_000 },
    { label: "Summary", tokens: 4_000 },
  ]
  const result = contextUsage(after, 128_000, before)
  assert.equal(result.total, 36_000)
  assert.equal(result.beforeTotal, 84_000)
  assert.equal(result.remaining, 92_000)
  assert.equal(result.delta, -48_000)
  assert.deepEqual(
    result.rows.map(({ label, delta }) => [label, delta]),
    [
      ["System", 0],
      ["Messages", -44_000],
      ["Summary", 4000],
      ["Attachments", -8000],
    ],
  )
  assert.equal(contextUsage([{ label: "Bad", tokens: Number.NaN }], 0).total, 0)
  assert.equal(
    contextUsage(
      [
        { label: "Repeated", tokens: 5 },
        { label: "Repeated", tokens: 10 },
      ],
      20,
    ).total,
    15,
  )
})

test("mosaic readiness uses real image load and bounded deterministic geometry", () => {
  assert.deepEqual(mosaicGrid(8, 6), mosaicGrid(8, 6))
  assert.equal(mosaicGrid(99, 99).tiles.length, 16 * 12)
  assert.equal(mosaicGrid(1, 1).tiles.length, 4)
  assert.equal(mosaicStatus("ready", true, "loading"), "loading")
  assert.equal(mosaicStatus("loading", true, "ready"), "loading")
  assert.equal(mosaicStatus("ready", true, "ready"), "ready")
  assert.equal(mosaicStatus("ready", false, "ready"), "loading")
  assert.equal(mosaicStatus("ready", true, "error"), "error")
})

test("saved prompts search title, category and text without mutating caller records", () => {
  const prompts = [
    { id: "a", title: "Review changes", category: "Engineering", text: "Find edge cases and risks." },
    { id: "b", title: "Summarize notes", category: "Writing", text: "Review the meeting decisions." },
    { id: "c", title: "Refine draft", category: " all ", text: "Review tone." },
  ]
  assert.deepEqual(
    filterPrompts(prompts, " REVIEW risk", allPrompts).map((prompt) => prompt.id),
    ["a"],
  )
  assert.deepEqual(
    filterPrompts(prompts, "review", promptCategoryValue("Writing")).map((prompt) => prompt.id),
    ["b"],
  )
  assert.deepEqual(
    filterPrompts(prompts, "", promptCategoryValue("all")).map((prompt) => prompt.id),
    ["c"],
  )
  assert.equal(promptCategories(prompts).length, 4)
  assert.deepEqual(
    groupPrompts([...prompts, { ...prompts[0], id: "d" }]).map((group) => [
      group.category,
      group.prompts.map((prompt) => prompt.id),
    ]),
    [
      ["Engineering", ["a", "d"]],
      ["Writing", ["b"]],
      ["all", ["c"]],
    ],
  )
  assert.equal(prompts[2].category, " all ")
  assert.equal(cleanPromptDraft({ title: " ", category: "Writing", text: "Hello" }), undefined)
  assert.deepEqual(cleanPromptDraft({ title: " Draft ", category: " Writing ", text: " Body " }), {
    title: "Draft",
    category: "Writing",
    text: "Body",
  })
})

const fleetTask: FleetTask = {
  id: "history",
  title: "Index Git history",
  provider: "Claude",
  model: "Opus 5.5",
  branch: "wt/git-history",
  worktree: "/studio/indexer",
  environment: "worktree",
  column: "running",
  summary: "Indexing commits",
  additions: 12,
  deletions: 3,
  tokens: 1250,
  elapsed: 90,
  checksPassed: 2,
  checksTotal: 3,
}

test("Fleet groups tasks by lane in caller order and counts tokens across all lanes", () => {
  assert.deepEqual(fleetSummary([]), { queued: 0, running: 0, review: 0, done: 0, totalTokens: 0 })
  assert.deepEqual(groupFleetTasks([]), { queued: [], running: [], review: [], done: [] })
  const tasks: FleetTask[] = [
    fleetTask,
    { ...fleetTask, id: "start", column: "queued" },
    { ...fleetTask, id: "review", column: "review" },
    { ...fleetTask, id: "build", column: "running" },
    { ...fleetTask, id: "cache", column: "done", tokens: 25 },
  ]
  assert.deepEqual(fleetSummary(tasks), { queued: 1, running: 2, review: 1, done: 1, totalTokens: 5025 })
  assert.deepEqual(groupFleetTasks(tasks), {
    queued: [tasks[1]],
    running: [tasks[0], tasks[3]],
    review: [tasks[2]],
    done: [tasks[4]],
  })
  assert.deepEqual(adjacentFleetColumns("queued"), ["running"])
  assert.deepEqual(adjacentFleetColumns("running"), ["queued", "review"])
  assert.deepEqual(adjacentFleetColumns("review"), ["running", "done"])
  assert.deepEqual(adjacentFleetColumns("done"), ["review"])
  assert.deepEqual([0, 999, 12_340, 2_000_000].map(formatTokens), ["0", "999", "12.3k", "2M"])
  assert.deepEqual([-1, 59, 125, "1h"].map(formatFleetElapsed), ["0s", "59s", "2m 05s", "1h"])
})

test("Fleet combines environment and multi-term search without making repeated task titles ambiguous", () => {
  const remote: FleetTask = { ...fleetTask, id: "preview", environment: "remote", provider: "Codex", model: "astra" }
  const tasks = Object.freeze([remote, fleetTask])
  assert.deepEqual([...fleetLabels(tasks).values()], ["Index Git history (preview)", "Index Git history (history)"])
  for (const query of ["  git   HISTORY ", "wt/git-", "/STUDIO/INDEXER", "  "]) {
    assert.deepEqual(filterFleetTasks(tasks, { query, environment: "all" }), tasks)
  }
  assert.deepEqual(filterFleetTasks(tasks, { query: " Opus  CLAUDE indexer", environment: "worktree" }), [fleetTask])
  assert.deepEqual(filterFleetTasks(tasks, { query: "astra", environment: "worktree" }), [])
  assert.deepEqual(filterFleetTasks(tasks, { query: "history", environment: "remote" }), [remote])
  assert.deepEqual(filterFleetTasks(tasks, { query: "missing", environment: "all" }), [])
  assert.deepEqual(filterFleetTasks(tasks, { query: "", environment: "local" }), [])
})

test("feedback ranking preserves ties, normalizes tallies, and distinguishes duplicate titles", () => {
  const requests = [
    { id: "a", title: "Export", votes: 24, createdAt: 2 },
    { id: "b", title: "Export", votes: 24, createdAt: 3 },
    { id: "c", title: "Shortcuts", votes: 60 },
    { id: "d", title: "Digest", votes: -1, createdAt: 1 },
  ]
  assert.deepEqual(
    rankFeedback(requests, "votes").map((request) => request.id),
    ["c", "a", "b", "d"],
  )
  assert.deepEqual(
    rankFeedback(requests, "recent").map((request) => request.id),
    ["b", "a", "d", "c"],
  )
  assert.deepEqual(
    requests.map((request) => request.id),
    ["a", "b", "c", "d"],
  )
  assert.equal(feedbackVotes(Number.NaN), 0)
  assert.equal(feedbackVotes(-1), 0)
  assert.equal(formatFeedbackVotes(12000), "12K")
  assert.equal(feedbackVoteLabel(requests[0], requests), "Vote for Export (a)")
  assert.equal(feedbackVoteLabel(requests[2], requests), "Vote for Shortcuts")
})

test("pending actions reject duplicate submissions and recover after a provider failure", async () => {
  const pending: boolean[] = []
  const errors: string[] = []
  const run = createPendingAction(
    (value) => pending.push(value),
    (message) => errors.push(message),
  )
  const waiting = run(async () => {
    throw new Error("Service unavailable")
  })
  let calls = 0
  await run(() => calls++)
  assert.equal(calls, 0)
  await waiting
  await run(() => calls++)
  assert.equal(calls, 1)
  assert.deepEqual(pending, [true, false, true, false])
  assert.deepEqual(errors, ["", "Service unavailable", ""])
})

test("each block installs its own styles alongside the common shell", () => {
  const selectors = {
    "agent-composer": "[data-block-composer-stage]",
    "agent-workspace": "[data-block-workspace-tree]",
    "approval-inbox": '[data-sodium-block="approval-inbox"]',
    "document-processing-desk": "[data-block-tabs]",
    "evaluation-dashboard": "[data-block-eval-svg]",
    "execution-inspector": '[data-slot="waterfall"]',
    "usage-dashboard": "[data-block-chart-plot]",
    "workflow-editor": "[data-block-step-list]",
  }
  for (const [name, selector] of Object.entries(selectors)) {
    const styles = registry.find((item) => item.name === name)!.sharedFiles.filter((file) => file.path.endsWith(".css"))
    assert.ok(styles.some((file) => file.path === "shared/ui/block-layout.css"))
    assert.ok(
      styles.every((file) => !file.target.endsWith("/block-shell.css")),
      "Preserve previously installed block styles",
    )
    assert.ok(styles.some((file) => file.path === `shared/ui/${name}.css` && source(file.path).includes(selector)))
    const css = styles.map((file) => source(file.path)).join("\n")
    for (const [other, marker] of Object.entries(selectors))
      if (other !== name) assert.ok(!css.includes(marker), `${name} ships ${other} styles`)
  }
})

test("block examples own their sample records and simulated replies", () => {
  const fixtures = {
    "agent-composer": "opening-hours.test.ts",
    "agent-workspace": "Pottery demonstration",
    "execution-inspector": "RUN-0248",
    "approval-inbox": "AR-104",
    "evaluation-dashboard": "EV-01",
    "document-processing-desk": "concert-catering.pdf",
    "usage-dashboard": "Re-index the help center",
    "workflow-editor": "Receive request",
    "audit-log": "evt_8f2a41",
    "account-settings": "Firefox on macOS",
    "api-keys": "Analytics export",
    "status-page": "webhooks-delayed",
    "sign-in": "demoSignIn",
    "interactive-accordion-gallery": "Interlocking elliptical paths",
  }
  for (const framework of FRAMEWORKS) {
    const installed = new Set<string>()
    for (const [name, record] of Object.entries(fixtures)) {
      assert.ok(source(`${framework}/examples/${name}.tsx`).includes(record), name)
      for (const item of resolveDependencies(name)) {
        for (const file of filesFor(item, framework)) installed.add(file.path)
      }
    }
    for (const path of installed) {
      const code = source(path)
      for (const record of Object.values(fixtures))
        assert.ok(!code.includes(record), `${path} contains fixture ${record}`)
    }
  }
})

test("each framework publishes shadcn settings that point @sodium at its own registry", () => {
  for (const framework of FRAMEWORKS) {
    const { registries } = json(`r/${framework}/components.json`)
    assert.ok(
      registries["@sodium"].endsWith(`/r/${framework}/{name}.json`),
      "shadcn resolves @sodium to the React registry unless a project says otherwise",
    )
  }
})

test("copy prompts delegate shared setup to llms.txt and retain framework-specific dependency order", () => {
  const base = "https://sodium.example"
  const setup = llmsTxt(base)
  assert.match(setup, /## Setup \(once per project\)/)
  assert.match(setup, /optimizeDeps: \{ exclude: \["@ui-sdk\/core"\] \}/)
  assert.match(setup, /src\/styles\/sodium.css/)
  for (const framework of FRAMEWORKS) {
    assert.ok(setup.includes(registryUrl(base, framework, "theme")))
    for (const item of registry) {
      const prompt = installPrompt(item.name, base, framework)
      assert.ok(prompt.includes(`${base}/llms.txt`))
      assert.equal(prompt.includes(registryUrl(base, framework, item.name, "md")), item.layer !== null)
      const urls = [...prompt.matchAll(/^- (https?:\/\/\S+\.json)$/gm)].map((match) => match[1])
      assert.deepEqual(
        urls,
        resolveDependencies(item.name).map((dep) => registryUrl(base, framework, dep.name)),
      )
      assert.ok(!prompt.includes("optimizeDeps"), `${item.name}: shared Vite setup repeated`)
    }
  }
})

test("composition layers describe reuse independently of the catalog route", () => {
  const byName = new Map(registry.map((item) => [item.name, item]))
  assert.equal(byName.get("hover-collection")?.layer, "primitive")
  assert.equal(byName.get("bento")?.layer, "primitive")
  assert.equal(byName.get("interactive-accordion-gallery")?.layer, "component")
  assert.equal(byName.get("toggle")?.layer, "component")
  assert.equal(byName.get("text-highlight")?.layer, "component")
  assert.equal(byName.get("comparison-table")?.layer, "block")
  for (const item of registry) {
    if (item.type === "registry:style") {
      assert.equal(item.layer, null)
      continue
    }
    assert.ok(item.layer && REGISTRY_LAYERS.includes(item.layer), item.name)
    for (const name of item.registryDependencies) {
      const dependency = byName.get(name)
      assert.ok(dependency, name)
      if (dependency.layer) {
        assert.ok(
          REGISTRY_LAYERS.indexOf(dependency.layer) <= REGISTRY_LAYERS.indexOf(item.layer),
          `${item.name} depends on a higher layer: ${name}`,
        )
      }
    }
  }
})

test("one registry defines both implementations and their shared stylesheets", () => {
  unique(
    registry.map((item) => item.name),
    "registry item names",
  )
  for (const item of registry) {
    for (const dependency of item.registryDependencies) {
      assert.ok(
        registry.some((entry) => entry.name === dependency),
        `${item.name}: missing dependency ${dependency}`,
      )
    }
    for (const file of item.sharedFiles) {
      assert.ok(file.path.startsWith("shared/"), `${item.name}: non-shared asset ${file.path}`)
      source(file.path)
    }
    const targets = FRAMEWORKS.map((framework) => {
      const files = filesFor(item, framework)
      unique(
        files.map((file) => file.target),
        `${framework}/${item.name} targets`,
      )
      for (const file of item.implementations?.[framework] ?? []) {
        assert.ok(file.path.startsWith(`${framework}/`), `${item.name}: incorrect adapter source ${file.path}`)
        const code = source(file.path)
        for (const match of code.matchAll(/import\s+"\.\/([\w-]+\.css)"/g)) {
          assert.ok(
            item.sharedFiles.some((asset) => asset.target === `src/components/ui/${match[1]}`),
            `${file.path}: missing shared CSS ${match[1]}`,
          )
        }
      }
      if (item.type === "registry:ui") {
        assert.ok(item.implementations?.[framework]?.length, `${framework}/${item.name}: missing implementation`)
        assert.ok(source(`${framework}/examples/${item.name}.tsx`), `${framework}/${item.name}: missing example`)
      }
      return files.map((file) => file.target).sort()
    })
    assert.deepEqual(targets[0], targets[1], `${item.name}: framework install targets differ`)
  }
})

test("both themes emit every manifest token and map each Tailwind token to its CSS value", () => {
  const css = source("shared/styles/theme.css")
  const tailwind = source("shared/styles/theme-tailwind.css")
  const inlineTheme = tailwind.match(/@theme inline\s*\{([^}]+)\}/)?.[1]
  assert.ok(inlineTheme)
  for (const { cssVar, value, themeVar } of SODIUM_TOKENS) {
    const declaration = `${cssVar}: ${value};`
    assert.ok(css.includes(declaration), cssVar)
    assert.ok(tailwind.includes(declaration), cssVar)
    assert.ok(inlineTheme.includes(`${themeVar}: var(${cssVar});`), themeVar)
  }
})

for (const framework of FRAMEWORKS) {
  test(`${framework}: Tailwind v4 theme ships licensed CSS and replaces the transitive theme in prompts`, () => {
    const theme = json(`r/${framework}/theme-tailwind.json`)
    assert.equal(theme.type, "registry:style")
    assert.equal(theme.files.length, 1)
    const [file] = theme.files
    assert.equal(file.target, "src/styles/sodium-tailwind.css")
    for (const fragment of [
      readFileSync(join(root, "LICENSE"), "utf8").trim(),
      "@layer ui-sdk, theme, base, sodium, components, utilities;",
      '@import "tailwindcss";',
      "@theme inline",
      "@custom-variant",
      "@utility",
    ])
      assert.ok(file.content.includes(fragment), fragment)

    const base = "https://sodium.example"
    for (const item of uiItems) {
      const plain = installPrompt(item.name, base, framework)
      const tailwind = installPrompt(item.name, base, framework, "tailwind")
      assert.equal(
        tailwind,
        plain.replace(registryUrl(base, framework, "theme"), registryUrl(base, framework, "theme-tailwind")),
      )
      assert.ok(!tailwind.includes(registryUrl(base, framework, "theme")), item.name)
    }
  })
  test(`${framework}: generated registry contains exactly the public items and installs the selected adapter`, () => {
    const prefix = `r/${framework}`
    const primitiveOwners = new Map(
      registry
        .filter((item) => item.layer === "primitive")
        .flatMap((item) => filesFor(item, framework).map((file) => [file.target, item.name] as const)),
    )
    const manifest = JSON.parse(readFileSync(join(root, "package.json"), "utf8"))
    const packages = { ...manifest.dependencies, ...manifest.devDependencies }
    const license = readFileSync(join(root, "LICENSE"), "utf8").trim()
    const theme = json(`${prefix}/theme.json`)
    assert.deepEqual(theme.dependencies, [`@ui-sdk/core@${packages["@ui-sdk/core"]}`])
    assert.ok(
      theme.files
        .find((file: { target: string }) => file.target === "src/styles/sodium.css")
        ?.content.includes(license),
    )
    const index = json(`${prefix}/index.json`)
    const catalog = json(`${prefix}/registry.json`)
    assert.equal(catalog.homepage, index.homepage)
    assert.deepEqual(
      catalog.items,
      registry.map((item) => ({
        name: item.name,
        type: item.type,
        title: item.title,
        description: item.description,
        meta: { layer: item.layer },
        files: filesFor(item, framework).map(({ path, target }) => ({
          path: `registry/${path}`,
          type: item.type,
          target,
        })),
      })),
    )
    assert.deepEqual(
      index.items.map((item: { name: string; meta: { layer: string | null; viewport?: string } }) => [
        item.name,
        item.meta.layer,
      ]),
      registry.map((item) => [item.name, item.layer]),
    )
    const expectedFiles = [
      "registry.json",
      "index.json",
      "components.json",
      "llms-full.txt",
      ...registry.map((item) => `${item.name}.json`),
      ...registry.filter((item) => item.layer).map((item) => `${item.name}.md`),
    ]
    assert.deepEqual(readdirSync(join(output, prefix)).sort(), expectedFiles.sort())
    for (const item of registry) {
      const generated = json(`${prefix}/${item.name}.json`)
      assert.equal(generated.meta.layer, item.layer)
      assert.deepEqual(generated.dependencies, dependenciesFor(item, framework))
      if (item.type === "registry:ui") {
        assert.ok(resolveDependencies(item.name).some((dep) => dep.name === "theme"))
        const adapter = `@ui-sdk/${framework}`
        assert.ok(generated.dependencies.includes(`${adapter}@${packages[adapter]}`))
        for (const pkg of FRAMEWORK_INFO[framework].packages) {
          assert.ok(generated.dependencies.includes(pkg), `${framework}/${item.name}: missing setup dependency ${pkg}`)
        }
      }
      assert.deepEqual(
        generated.registryDependencies.map((url: string) => new URL(url).pathname),
        item.registryDependencies.map((dep) => `/r/${framework}/${dep}.json`),
      )
      assert.deepEqual(
        generated.files,
        filesFor(item, framework).map((file) => ({
          path: `registry/${file.path}`,
          type: item.type,
          target: file.target,
          content: source(file.path),
        })),
      )
      const chain = resolveDependencies(item.name)
      assert.equal(chain.at(-1)?.name, item.name)
      const installed = new Set(chain.flatMap((dep) => filesFor(dep, framework).map((file) => file.target)))
      for (const file of filesFor(item, framework)) {
        const owner = primitiveOwners.get(file.target)
        if (owner) assert.equal(item.name, owner, `${item.name} bundles the public primitive ${owner}`)
        if (!/\.tsx?$/.test(file.target)) continue
        for (const [, specifier] of source(file.path).matchAll(
          /(?:\bfrom\s+|\bimport\s*)["']((?:@\/|\.{1,2}\/)[^"']+)["']/g,
        )) {
          const path = specifier.startsWith("@/")
            ? `src/${specifier.slice(2)}`
            : posix.join(posix.dirname(file.target), specifier)
          const target = ["", ".ts", ".tsx"].map((ext) => path + ext).find((candidate) => installed.has(candidate))
          assert.ok(target, `${file.path}: missing installed import ${specifier}`)
          const primitive = primitiveOwners.get(target)
          if (primitive && primitive !== item.name) {
            assert.ok(item.registryDependencies.includes(primitive), `${file.path}: declare dependency on ${primitive}`)
          }
        }
      }
    }
  })
}

test("every variant ships for both frameworks, imports registered components and reaches the Markdown docs", () => {
  for (const [component, variants] of Object.entries(VARIANTS)) {
    const item = registry.find((entry) => entry.name === component)
    assert.ok(item?.type === "registry:ui", `variants for unknown component ${component}`)
    unique(Object.values(variants), `${component} variant titles`)
    for (const framework of FRAMEWORKS) {
      const dir = join(root, "registry", framework, "variants", component)
      const files = readdirSync(dir)
        .filter((file) => file.endsWith(".tsx"))
        .map((file) => file.slice(0, -4))
        .sort()
      assert.deepEqual(
        files,
        Object.keys(variants).sort(),
        `${framework}/${component}: variant files differ from the registry`,
      )
      const markdown = publicFile(`r/${framework}/${component}.md`)
      for (const variant of variantsFor(component)) {
        const code = source(variantPath(framework, component, variant.name))
        for (const [, dep] of code.matchAll(/from\s+"@\/components\/ui\/([\w-]+)"/g)) {
          assert.ok(
            uiItems.some((entry) => entry.name === dep),
            `${framework}/${component}/${variant.name}: imports unknown component ${dep}`,
          )
        }
        assert.ok(
          markdown.includes(`### ${variant.title}`),
          `${framework}/${component}.md: missing variant ${variant.title}`,
        )
      }
    }
  }
})

test("showcases have public source, a complete example and verified agent steps", () => {
  assert.ok(showcaseItems.length > 0)
  for (const item of showcaseItems) {
    if (item.category === "Blocks") assert.equal(item.layer, "block")
    if (item.category === "Templates") assert.equal(item.layer, "template")
    assert.equal(item.type, "registry:ui")
    assert.ok(item.features!.length > 0)
    assert.ok(item.steps!.length > 0)
    assert.ok(item.agent?.actions.length)
    for (const framework of FRAMEWORKS) {
      assert.ok(json(`r/${framework}/${item.name}.json`).files.length >= 2)
      assert.ok(publicFile(`r/${framework}/${item.name}.md`).includes(item.title))
    }
  }
})

test("artifact comparison preserves both complete versions, including whitespace", () => {
  const pairs = [
    ["", "A new paragraph"],
    ["Old text", ""],
    ["sync automatically when", "sync on their own when"],
    ["one  two", "one two"],
    ["you choose which version to keep.", "both versions are kept side by side for you to merge."],
    ["word ".repeat(1100), "other ".repeat(1100)],
  ]
  for (const [before, after] of pairs) {
    const segments = diffWords(before, after)
    assert.equal(
      segments
        .filter((s) => s.type !== "add")
        .map((s) => s.text)
        .join(""),
      before,
    )
    assert.equal(
      segments
        .filter((s) => s.type !== "del")
        .map((s) => s.text)
        .join(""),
      after,
    )
  }
})

test("a compiled brief excludes unread or excluded evidence", () => {
  const sources = [
    { id: "ready", title: "Reviewed transcript", status: "read" as const },
    { id: "pending", title: "Still collecting", status: "reading" as const },
  ]
  const findings = [
    { id: "one", text: "Supported", sources: ["ready", "pending"] },
    { id: "two", text: "Not verified", sources: ["pending"] },
  ]
  const verdicts = { one: "kept" as const, two: "kept" as const }
  const review = { excluded: [], verdicts }
  assert.ok(findingSupported(findings[0], sources, review))
  assert.ok(!findingSupported(findings[1], sources, review))
  assert.deepEqual(researchBrief(sources, findings, review), { findings: [findings[0]], sources: [sources[0]] })
  assert.deepEqual(researchBrief(sources, findings, { excluded: ["ready"], verdicts }), { findings: [], sources: [] })
})

test("subscription quote uses net annual savings and monthly equivalent without rounding each line separately", () => {
  const plans = [{ id: "team", name: "Team", price: { monthly: 10, annual: 100 }, features: {} }]
  const extras = [{ id: "storage", label: "Storage", price: { monthly: 1, annual: 20 } }]
  const quote = planQuote(
    plans,
    extras,
    { planId: "team", cycle: "annual", addOnIds: ["storage"] },
    { planId: "team", cycle: "monthly", addOnIds: ["storage"] },
  )
  assert.equal(quote.total, 120)
  assert.equal(quote.perMonth, 10)
  assert.equal(quote.annualSavings, 12)
  assert.equal(quote.change, "switch")
})

test("kinetic typography preserves graphemes, deterministically resolves text and keeps shared slots", async () => {
  const { rollingCharacters } = await import("../registry/shared/lib/sodium-rolling-text.ts")
  const { scrambleCharacters } = await import("../registry/shared/lib/sodium-text-scramble.ts")
  const { morphCharacters } = await import("../registry/shared/lib/sodium-text-morph.ts")

  const text = "A e\u0301 👩‍💻"
  assert.deepEqual(rollingCharacters(text), ["A", " ", "e\u0301", " ", "👩‍💻"])
  const scramble = scrambleCharacters(text)
  assert.deepEqual(scrambleCharacters(text), scramble)
  assert.ok(scramble.every((char) => char.frames.length === 5))
  assert.equal(scramble.map((char) => char.frames.at(-1)).join(""), text)

  const shared = morphCharacters("letter")
  const reordering = morphCharacters("retell")
  assert.equal(new Set(shared.map((char) => char.key)).size, shared.length)
  assert.deepEqual(
    shared.filter((char) => reordering.some((next) => next.key === char.key)).map((char) => char.text),
    ["l", "e", "t", "e", "r"],
  )
})

test("bento bands fill every cell exactly once for mixed shapes and collection sizes", () => {
  const shapes: BentoItemSpec[] = [
    {},
    { shape: "wide" },
    { shape: "tall" },
    { shape: "tall", compactTall: true },
    { shape: "broad-tall" },
  ]
  function check(items: BentoItemSpec[]) {
    for (const tracks of [1, 2, 6] as const) {
      const placements = packBento(items, tracks)
      assert.equal(placements.length, items.length)
      const cells = new Set<number>()
      let rows = 0
      for (const { row, column, width, height } of placements) {
        assert.ok(row >= 1 && column >= 1 && width > 0 && height > 0 && column + width - 1 <= tracks)
        rows = Math.max(rows, row + height - 1)
        for (let y = row; y < row + height; y++) {
          for (let x = column; x < column + width; x++) {
            const cell = (y - 1) * tracks + x
            assert.ok(!cells.has(cell), "overlapping tiles")
            cells.add(cell)
          }
        }
      }
      assert.equal(cells.size, rows * tracks, "unoccupied cells")
    }
    if (items.length < 6) for (const shape of shapes) check([...items, shape])
  }
  check([])
})

test("bento keeps compact metrics one row tall when mixed with release activity", () => {
  const items: BentoItemSpec[] = [{}, { shape: "tall" }, { shape: "wide" }, {}, {}, {}]
  for (const tracks of [2, 6] as const) {
    for (const count of [4, 6]) {
      const tiles = packBento(items.slice(0, count), tracks)
      assert.deepEqual(
        tiles.map((tile) => tile.height),
        [1, 2, 1, 1, 1, 1].slice(0, count),
      )
    }
  }
})

test("compiler rejects cycles and upward edges before publication", () => {
  const toggle = registry.find((i) => i.name === "toggle")!
  const make = (name: string, deps: string[]) => ({ ...toggle, name, registryDependencies: deps })
  assert.throws(() => createCatalog([make("a", ["b"]), make("b", ["a"])]), /cycle/)
  assert.throws(() => createCatalog([make("a", ["b"]), { ...make("b", []), layer: "block" }]), /higher layer/)
  assert.throws(() => createCatalog([make("a", ["b"])]), /Unknown registry item/)
})

test("compiled releases are reproducible and example installation plans stay separate", () => {
  for (const fw of FRAMEWORKS) {
    const { snapshot, archive, items } = compileDistribution(fw)
    const index = json(`r/${fw}/index.json`)
    assert.deepEqual(index.snapshot, snapshot)
    assert.ok(archive.equals(readFileSync(join(output, snapshot.path))))
    for (const item of items) {
      const published = json(`r/${fw}/${item.name}.json`)
      assert.deepEqual(published.meta.snapshot, snapshot)
      assert.deepEqual(
        published.meta.resources,
        index.items.find((entry: { name: string }) => entry.name === item.name).meta.resources,
      )
      for (const file of item.files) assert.equal(published.meta.hashes[file.target], digest(file.content))
      if (!item.demos) continue
      const md = publicFile(`r/${fw}/${item.name}.md`)
      for (const demo of [item.demos.example, ...item.demos.variants]) {
        const prompt = installPrompt(item.name, "https://example.org", fw, "tailwind", demo.dependencies, demo.title)
        assert.ok(md.includes(demo.code.trimEnd()))
        for (const dep of demo.dependencies) {
          assert.ok(prompt.includes(`/${fw}/${dep}.json`))
          assert.ok(md.includes(`/${fw}/${dep}.json`))
        }
        assert.ok(!prompt.includes("/theme.json"))
      }
    }
    const dialog = json(`r/${fw}/dialog.json`)
    assert.deepEqual(dialog.meta.demos.example, ["input"])
    assert.ok(!dialog.registryDependencies.some((url: string) => url.endsWith("/input.json")))
    assert.deepEqual(json(`r/${fw}/input.json`).meta.demos.variants["with-button"], ["button"])
  }
})

test("primitives without package dependencies install the same files for every framework", () => {
  const releases = FRAMEWORKS.map((framework) => new Map(compileDistribution(framework).items.map((i) => [i.name, i])))
  const closure = (name: string, items = releases[0]) =>
    resolveDependencies(name).map((part) => {
      const { files, dependencies, registryDependencies, meta } = items.get(part.name)!
      return { name: part.name, layer: meta.layer, files, dependencies, registryDependencies, hashes: meta.hashes }
    })
  const portable = registry
    .filter((item) => item.layer === "primitive" && closure(item.name).every((part) => !part.dependencies.length))
    .map((item) => item.name)
  for (const name of portable) {
    for (const items of releases) assert.deepEqual(closure(name, items), closure(name), name)
    for (const part of closure(name)) {
      assert.equal(part.layer, "primitive", `${name} needs ${part.name}, so sodium add asks for a framework`)
      for (const { target, content } of part.files) {
        assert.match(target, /^src\/(lib|styles)\/[\w-]+\.(ts|css)$/)
        assert.doesNotMatch(content, /from "(react|solid-js|@solidjs|@ui-sdk)\b/, target)
      }
    }
  }
  for (const name of ["clipboard", "flip", "bento-layout", "leave", "move", "unfold", "arrive", "send", "reply"])
    assert.ok(portable.includes(name), `${name} must install without a framework or theme`)
})

test("FLIP animates with its own timing when the page has no theme", async (t) => {
  const { flip, flipPresence } = await import("../registry/shared/lib/sodium-flip.ts")
  const page = globalThis as Record<string, unknown>
  const ease = "cubic-bezier(0.32, 0.72, 0, 1)"
  page.MutationObserver = class {
    observe() {}
    disconnect() {}
  }
  page.CSS = { supports: (_: string, value: string) => value.startsWith("cubic-bezier") }
  t.after(() => {
    delete page.MutationObserver
    delete page.CSS
  })
  function animate(tokens: Record<string, string>, reduced: boolean, act: "move" | "enter") {
    const calls: { keyframes: Keyframe[]; options: KeyframeAnimationOptions }[] = []
    let commit = () => {}
    let top = 0
    const defaultView = {
      matchMedia: () => ({ matches: reduced, addEventListener() {}, removeEventListener() {} }),
      requestAnimationFrame: (run: () => void) => ((commit = run), 1),
      cancelAnimationFrame() {},
      getComputedStyle: () => ({ getPropertyValue: (name: string) => tokens[name] ?? "" }),
    }
    const row = {
      getBoundingClientRect: () => ({ left: 0, top, width: 10, height: 10 }),
      getAttribute: () => "row",
      closest: () => null,
      animate(keyframes: Keyframe[], options: KeyframeAnimationOptions) {
        calls.push({ keyframes, options })
        return { finished: Promise.resolve(), cancel() {} }
      },
    }
    const rows: (typeof row)[] = act === "move" ? [row] : []
    const list = {
      ownerDocument: { defaultView, activeElement: null },
      children: rows,
      isConnected: true,
      getBoundingClientRect: row.getBoundingClientRect,
      querySelectorAll: (selector: string) => (selector === ".row" ? [...rows] : []),
    }
    const target = Object.assign(row, { parentElement: list, ownerDocument: list.ownerDocument })
    if (act === "move") flip([{ el: target as unknown as HTMLElement, key: "row" }], () => ((top = 30), true))
    else flipPresence(list as unknown as HTMLElement, ".row", "data-id", () => rows.push(row) > 0, 1)
    commit()
    return calls
  }
  assert.deepEqual(animate({}, false, "move")[0].options, { duration: 300, easing: ease })
  assert.deepEqual(animate({}, false, "enter")[0].options, { duration: 220, easing: ease })
  assert.deepEqual(animate({}, true, "move"), [])
  assert.deepEqual(animate({}, true, "enter")[0], {
    keyframes: [{ opacity: 0 }, { opacity: 1 }],
    options: { duration: 150, easing: ease },
  })
  const theme = {
    "--sd-duration-slow": "0.45s",
    "--sd-spring-soft": "linear(0, 1)",
    "--sd-ease": "cubic-bezier(0, 0, 1, 1)",
  }
  assert.deepEqual(animate(theme, false, "move")[0].options, { duration: 450, easing: "cubic-bezier(0, 0, 1, 1)" })
})

test("voice session leaves the connecting state when the call cannot connect", async () => {
  const session = createVoiceSession(
    () => ({ respond: () => "", connect: () => Promise.reject(new Error("offline")) }),
    () => {},
  )
  session.start()
  session.say("Hello")
  await new Promise(setImmediate)
  const { state, failed, turns } = session.snapshot()
  assert.deepEqual({ state, failed, turns }, { state: "disconnected", failed: true, turns: [] })
})

test("workflow preview waits at review, returns to the writer and finishes after approval", async () => {
  const step = (id: string, kind: Step["kind"]): Step => ({ id, name: id, kind, instruction: id })
  const steps = [step("ask", "input"), step("draft", "transform"), step("check", "review"), step("send", "output")]
  const calls: string[] = []
  const run = createWorkflowRun(() => {})
  const settle = () => new Promise(setImmediate)
  run.start(steps, ({ id }, { revision }) => {
    calls.push(id + revision)
    return id
  })
  await settle()
  assert.equal(run.snapshot().status, "waiting")
  run.sendBack()
  await settle()
  assert.deepEqual(calls, ["ask0", "draft0", "draft1"])
  run.approve()
  run.approve()
  await settle()
  assert.equal(run.snapshot().status, "done")
  assert.deepEqual(calls, ["ask0", "draft0", "draft1", "send1"])
})

test("heatmap labels every month at the week holding its first day", async () => {
  const { buildHeatmapGrid } = await import("../registry/shared/lib/sodium-activity-heatmap.ts")
  const data = Array.from({ length: 180 }, (_, index) => ({
    date: new Date(Date.UTC(2026, 5, 4 + index)).toISOString().slice(0, 10),
    count: index % 5,
  }))
  const grid = buildHeatmapGrid(data, { value: "180d", label: "180d", days: 180 })
  assert.deepEqual(
    grid.months.map((month) => month.label),
    ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"],
  )
  for (const month of grid.months.slice(1))
    assert.ok(grid.weeks[month.weekIndex]!.some((cell) => cell.date.endsWith("-01")))
})

test("a degraded service never reports full uptime", async () => {
  const { uptime } = await import("../registry/shared/lib/sodium-status-page.ts")
  const incident = { id: "slow", service: "hooks", title: "Slow", impact: "degraded" as const, date: "", updates: [] }
  const service = { id: "hooks", name: "Webhooks" }
  assert.ok(uptime(service, [{ ...incident, daysAgo: 0, minutes: 1 }], "90") < 100)
  assert.equal(uptime(service, [], "90"), 100)
})
