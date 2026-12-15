import { createMemo, createSignal } from "solid-js"
import {
  AgentStudio,
  type AgentStudioThread,
  type AgentStudioTurn,
  type AgentStudioAutomation,
  type AgentStudioSkill,
  type AgentStudioServer,
  type AgentStudioSettings,
  type AgentStudioComposer,
} from "@/components/ui/agent-studio"

import type { GitCommit } from "@/components/ui/git-history"
import { studioRun } from "@/lib/sodium-agent-studio"
import type { TraceSpan } from "@/components/ui/execution-inspector"

const spaces = [
  { id: "core", name: "Sodium Core", monogram: "S" },
  { id: "docs", name: "Docs & MCP", monogram: "D" },
  { id: "labs", name: "Labs", monogram: "L" },
]
const projects = [
  { id: "sodium", name: "sodium", spaceId: "core" },
  { id: "docs", name: "docs-site", spaceId: "core" },
  { id: "mcp", name: "sodium-mcp", spaceId: "docs" },
  { id: "guides", name: "guides", spaceId: "docs" },
  { id: "motion", name: "motion-lab", spaceId: "labs" },
  { id: "tokens", name: "theme-lab", spaceId: "labs" },
]

const models = [
  { value: "gpt-6.3-astra", label: "gpt-6.3-astra", mark: "A", description: "Complex edits and code review" },
  { value: "gpt-6.2-sol", label: "gpt-6.2-sol", mark: "S", description: "Fast, focused changes" },
  { value: "opus", label: "Opus 5.5", mark: "C", description: "Claude · architecture and refactors" },
  { value: "deepseek", label: "DeepSeek V4.1", mark: "P", description: "Pi · tests and diagnostics" },
]

const preferences: AgentStudioSettings = {
  preventSleep: true,
  responseStyle: "Pragmatic",
  notifications: true,
  doubleSidebar: true,
  baseBranch: "main",
  autoReview: true,
  branchOnDetach: true,
  isolateThreads: true,
  autoRoute: true,
  runtime: "local",
}
const defaults: AgentStudioComposer = {
  model: models[0].value,
  effort: "balanced",
  mode: "goal",
  permissions: "approval",
}
const connections: AgentStudioServer[] = [
  { name: "sodium-mcp", transport: "stdio", profile: "Browser inspection · 12 tools", enabled: true },
  { name: "github", transport: "http", profile: "Issues and pull requests · 8 tools", enabled: true },
  { name: "postgres", transport: "stdio", profile: "Read-only queries · 3 tools", enabled: false },
]
const installed: AgentStudioSkill[] = [
  {
    name: "extract-taste",
    scope: "Project",
    description: "Capture the typography, spacing and motion of a reference page.",
    enabled: true,
  },
  {
    name: "improve-ui",
    scope: "Project",
    description: "Review a screen and refine its layout and interactions.",
    enabled: true,
  },
  {
    name: "sodium-mcp",
    scope: "Global",
    description: "Inspect a live component and compare browser captures.",
    enabled: true,
  },
  {
    name: "sodium-cli",
    scope: "Global",
    description: "Find registry items and install their source from the terminal.",
    enabled: false,
  },
]
const schedules: AgentStudioAutomation[] = [
  {
    id: "parity",
    name: "Nightly parity & a11y sweep",
    projectId: "sodium",
    cadence: "Daily at 02:00",
    prompt: "Compare React and Solid output and flag accessibility regressions.",
    enabled: true,
    lastRun: "Passed 6h ago",
    status: "complete",
  },
  {
    id: "visual",
    name: "PR visual diff check",
    projectId: "docs",
    cadence: "Every hour",
    prompt: "Compare open pull requests against the latest preview.",
    enabled: true,
    lastRun: "Passed 12m ago",
    status: "complete",
  },
  {
    id: "audit",
    name: "Dependency & token audit",
    projectId: "tokens",
    cadence: "Mondays at 09:00",
    prompt: "Check dependency updates and report unused theme tokens.",
    enabled: false,
    lastRun: "Passed 5d ago",
    status: "complete",
  },
]

const elements = [
  {
    id: "title",
    label: "Checkout",
    slot: "heading",
    selector: "#checkout h1",
    bounds: { width: 384, height: 40 },
    styles: { font: "600 28px Geist", padding: "0", radius: "0", contrast: "16.8:1" },
  },
  {
    id: "plan",
    label: "Studio Pro\n$24 / month",
    slot: "summary",
    selector: '#checkout [data-slot="summary"]',
    bounds: { width: 384, height: 48 },
    styles: { font: "500 16px Geist", padding: "0", radius: "0", contrast: "16.8:1" },
  },
  {
    id: "subscribe",
    label: "Start subscription",
    slot: "button",
    selector: '#checkout button[type="submit"]',
    bounds: { width: 384, height: 40 },
    styles: { font: "500 14px Geist", padding: "0 16px", radius: "12px", contrast: "16.8:1" },
    issue: "Increase the touch target from 40 to 44px.",
  },
  {
    id: "terms",
    label: "Secure checkout · Cancel anytime",
    slot: "caption",
    selector: "#checkout footer",
    bounds: { width: 384, height: 24 },
    styles: { font: "400 12px Geist", padding: "0", radius: "0", contrast: "6.1:1" },
  },
]

const starters = [
  { prompt: "Test search edge cases", mode: "goal" },
  { prompt: "Audit checkout mobile", mode: "goal" },
  { prompt: "Trace parity failures", mode: "plan" },
] as const

const workers = [
  {
    title: "Normalize input",
    provider: "Claude",
    model: "Opus 5.5",
    branch: "wt/normalize",
    seconds: 34,
    summary: "Mapped the index and input paths to one normalization helper. Trim after collapsing whitespace.",
  },
  {
    title: "Test mixed case",
    provider: "Pi",
    model: "DeepSeek V4.1",
    branch: "wt/search-spec",
    seconds: 26,
    summary: "Reproduced the mismatch with a mixed-case query and verified the fix against all eight cases.",
  },
]

const providers = [
  { provider: "Codex", model: "gpt-6.3-astra", elapsed: 48, checksPassed: 12, checksTotal: 12 },
  { provider: "Claude", model: "Opus 5.5", elapsed: 63, checksPassed: 10, checksTotal: 10 },
  { provider: "Pi", model: "DeepSeek V4.1", elapsed: 42, checksPassed: 8, checksTotal: 8 },
]

function assignedAgent(model: string) {
  return {
    ...providers[model === "opus" ? 1 : model === "deepseek" ? 2 : 0],
    model: models.find((item) => item.value === model)!.label,
  }
}

function history(thread: AgentStudioThread): GitCommit[] {
  const repository = projects.find((project) => project.id === thread.projectId)!.name
  const search = thread.id === "search"
  const base = { author: "Sodium", files: [], status: "passed" as const }
  const picker = thread.id === "recent"
  return [
    {
      ...base,
      id: "head",
      shortSha: search ? "a93d71e" : picker ? "10feb84" : "9ed6fa4",
      message: search
        ? "Share the query normalizer"
        : picker
          ? "Preserve pinned file order"
          : `Prepare ${thread.title}`,
      time: picker ? "18m" : "12m",
      status: picker ? "running" : "passed",
      parents: ["merge"],
      files: search
        ? [
            {
              path: "src/search.ts",
              lines: [
                { type: "add", text: "function normalize(text: string) {" },
                { type: "add", text: "  return text.trim().toLowerCase()" },
                { type: "add", text: "}" },
              ],
            },
          ]
        : [],
    },
    {
      ...base,
      id: "merge",
      shortSha: "b52a8cd",
      message: `Merge ${repository} checks`,
      time: "1h",
      refs: thread.branch === "main" ? [] : [{ kind: "branch", name: "main" }],
      parents: ["base", "checks"],
    },
    {
      ...base,
      id: "checks",
      shortSha: "23cbd8f",
      message: "Run parity on pull requests",
      time: "2h",
      parents: ["base"],
    },
    { ...base, id: "base", shortSha: "d0c19f3", message: `Update ${repository} dependencies`, time: "4h", parents: [] },
  ]
}

const headRef = { kind: "head", name: "HEAD" } as const

function withWorktrees(threads: AgentStudioThread[]): AgentStudioThread[] {
  return threads.map((thread) => {
    const [tip, ...ancestors] = thread.commits ?? []
    if (!tip) return thread
    const head: GitCommit = {
      ...tip,
      refs: [headRef, { kind: thread.scope === "worktree" ? "worktree" : "branch", name: thread.branch }],
    }
    const peers = threads.flatMap((peer): GitCommit[] => {
      const commit = peer.commits?.[0]
      if (!commit || peer.projectId !== thread.projectId || peer === thread || peer.scope !== "worktree") return []
      return [
        {
          ...commit,
          id: peer.id + "/" + commit.id,
          parents: ["merge"],
          refs: [{ kind: "worktree", name: peer.branch }],
        },
      ]
    })
    return { ...thread, commits: [head, ...peers, ...ancestors] }
  })
}

function searchSpans(turn: AgentStudioTurn, running: boolean): TraceSpan[] {
  const [normalize, tests] = workers
  const patch = (id: string) => turn.steps.find((step) => step.id === id)!.change!
  const source = patch("normalize")
  const spec = patch("regression")
  const code = (omit: "add" | "del") =>
    source.lines
      .filter((line) => line.type !== omit)
      .map((line) => line.text)
      .join("\n")
  const read = JSON.stringify({ path: source.path, lines: "1-48" })
  const status = running ? "running" : "complete"
  return [
    {
      value: "inspect",
      lane: "lead",
      label: "Plan & inspect",
      category: "model",
      status: "complete",
      start: 0,
      duration: 8000,
      tokens: "3.4K in · 410 out",
      detail: "Identify the shared search key and split implementation from regression coverage.",
      input: turn.prompt,
      output: turn.reasoning,
    },
    {
      value: "delegate",
      lane: "lead",
      label: "Delegate worktrees",
      kind: "fork",
      category: "subagent",
      status: "complete",
      start: 8000,
      duration: 400,
      detail: "Start two workers in isolated worktrees.",
      input: JSON.stringify({ branches: workers.map((worker) => worker.branch) }),
      output: workers.map((worker) => `Spawned ${worker.provider} · ${worker.title} (${worker.branch})`).join("\n"),
    },
    {
      value: normalize.branch,
      lane: normalize.branch,
      label: normalize.title,
      category: "subagent",
      status: "complete",
      start: 8000,
      duration: normalize.seconds * 1000,
      tokens: "7.8K",
      detail: "Share one normalization path between indexing and lookup.",
      input: "Collapse repeated whitespace before trimming and folding case.",
      output: normalize.summary,
      children: [
        {
          value: "read-normalize",
          label: "Read src/search.ts",
          category: "tool",
          status: "complete",
          start: 8600,
          duration: 18,
          detail: "Locate the original key builder.",
          input: read,
          output: code("add"),
        },
        {
          value: "edit-normalize",
          label: "Edit normalize()",
          category: "tool",
          status: "complete",
          start: 23000,
          duration: 1400,
          detail: "Replace runs of whitespace with a single space.",
          input: `apply_patch ${source.path}`,
          output: [
            source.header,
            ...source.lines.map((line) => ({ add: "+", del: "-", ctx: " " })[line.type] + line.text),
          ].join("\n"),
        },
        {
          value: "unit",
          label: "Run unit suite",
          category: "tool",
          status: "complete",
          start: 39600,
          duration: 1100,
          detail: "Check the existing normalization cases in isolation.",
          input: "$ pnpm test search -t normalize",
          output: "6/6 passed",
        },
      ],
    },
    {
      value: "read-search",
      lane: "lead",
      label: "Read src/search.ts",
      category: "tool",
      status: "complete",
      start: 25600,
      duration: 24,
      detail: "Confirm the index and query use the same helper.",
      input: read,
      output: code("del"),
    },
    {
      value: tests.branch,
      lane: tests.branch,
      label: tests.title,
      category: "subagent",
      status,
      start: 22000,
      duration: tests.seconds * 1000,
      tokens: "4.9K",
      detail: "Exercise mixed case, tabs and repeated spaces.",
      input: 'Check that "Salt   Lake" and "salt lake" produce the same key.',
      output: running ? "Regression added. Verifying search edge cases…" : tests.summary,
      children: [
        {
          value: "read-spec",
          label: "Read src/search.test.ts",
          category: "tool",
          status: "complete",
          start: 22400,
          duration: 15,
          detail: "Check the existing assertions for case folding.",
          input: JSON.stringify({ path: spec.path }),
          output: 'expect(normalize("Salt")).toBe("salt")',
        },
        {
          value: "write-spec",
          label: "Write edge cases",
          category: "tool",
          status: "complete",
          start: 32000,
          duration: 920,
          detail: "Add a mixed-case query with repeated spaces.",
          input: `apply_patch ${spec.path}`,
          output: spec.lines.map((line) => "+" + line.text).join("\n"),
        },
        {
          value: "verify",
          label: "Verify search edge cases",
          category: "tool",
          status,
          start: 41000,
          duration: 7000,
          detail: "Check tabs and line breaks against the same normalized key.",
          input: "$ pnpm test search -t whitespace",
          output: running ? "PASS  repeated spaces\nPASS  tabs\nRUN   line breaks" : "3/3 passed",
        },
      ],
    },
    {
      value: "test-search",
      lane: "lead",
      label: "Ran pnpm test search",
      category: "tool",
      status: "complete",
      start: 42400,
      duration: 1200,
      detail: "Run the combined search suite with both patches.",
      input: "$ pnpm test search",
      output: "8 passed (1.2s) · normalize collapses spaces",
    },
  ]
}

function trace(thread: AgentStudioThread): AgentStudioThread["trace"] {
  const turn =
    thread.turns.findLast((item) =>
      item.steps.some((step) => step.change && !step.committed && !thread.decisions[step.id]),
    ) ?? thread.turns.at(-1)
  if (!turn) return
  const run = studioRun(turn.steps, thread.decisions)
  const pending = run.pending.length > 0
  const rejected = !pending && turn.steps.some((step) => step.change && thread.decisions[step.id] === "discarded")
  const running = turn.steps.some((step) => step.status === "running")
  const elapsed = (turn.elapsed ?? 1) * 1000
  const search = turn.id === "search"
  const spans: TraceSpan[] = search
    ? searchSpans(turn, !!thread.activity)
    : [
        {
          value: "inspect",
          lane: "lead",
          label: "Inspect",
          category: "model",
          status: "complete",
          start: 0,
          duration: elapsed,
          detail: turn.reasoning,
          input: turn.prompt,
          output: turn.reasoning ?? turn.reply,
        },
        {
          value: "execute",
          lane: "lead",
          label: turn.steps[0]?.title ?? "Execute",
          category: turn.steps[0]?.tool ? "tool" : "model",
          status: running ? "running" : "complete",
          start: elapsed,
          duration: 2000,
          detail: turn.reply,
          input: turn.steps[0]?.tool?.detail,
          output: turn.steps[0]?.tool?.output,
        },
      ]
  const changes = turn.steps.filter((step) => step.change && (!pending || run.pending.includes(step.id)))
  if (changes.length) {
    const paths = [...new Set(changes.map((step) => step.change!.path))]
    const lines = changes.flatMap((step) => step.change!.lines)
    const count = (type: "add" | "del") => lines.filter((line) => line.type === type).length
    const summary = `${paths.length} ${paths.length === 1 ? "file" : "files"} (+${count("add")} −${count("del")})`
    spans.push({
      value: "review",
      lane: "lead",
      label: turn.approval ?? "Apply changes",
      category: "gate",
      kind: "wait",
      status: pending ? "waiting" : rejected ? "error" : "complete",
      start: search ? 44000 : elapsed + 2000,
      duration: search ? 4000 : 1000,
      detail: pending ? `Review the proposed patch for ${thread.branch}.` : `Review finished on ${thread.branch}.`,
      metadata: [["Branch", thread.branch]],
      input: [summary, ...paths].join("\n"),
      output: pending ? "Awaiting human approval" : run.receipt,
    })
  }
  return {
    id: `${thread.id}/${turn.id}`,
    turnId: turn.id,
    title: thread.title,
    context: Math.round(thread.segments.reduce((total, item) => total + item.tokens, 0) / 100) / 10 + "K",
    status: pending ? "waiting" : rejected ? "failed" : running ? "running" : "complete",
    reviewSpan: pending ? "review" : undefined,
    defaultExpanded: turn.workers?.map((worker) => worker.branch),
    lanes: [
      { id: "lead", label: turn.model ?? thread.agent?.provider ?? "Agent" },
      ...(turn.workers ?? []).map((worker) => ({
        id: worker.branch,
        label: `${worker.provider} · ${worker.model}`,
        meta: worker.branch,
      })),
    ],
    spans,
  }
}

const search: AgentStudioTurn = {
  workers,
  model: "Codex · gpt-6.3-astra",
  id: "search",
  prompt: "Ignore extra spaces in search. Add a test for mixed case and spacing.",
  reasoning:
    "The index and the search box share normalize(). Collapsing whitespace there keeps the two keys identical.",
  elapsed: 8,
  steps: [
    {
      id: "inspect",
      title: "Trace how search keys are built",
      status: "complete",
      tool: {
        name: "Read",
        detail: "src/search.ts",
        duration: "24 ms",
        output: "Both lookup and indexing use normalize().",
      },
    },
    {
      id: "reproduce",
      title: "Reproduce the mismatch",
      status: "complete",
      tool: {
        name: "Ran",
        detail: "pnpm test search",
        duration: "1.2 s",
        output: 'Expected "salt lake", received "salt   lake".',
      },
    },
    {
      id: "normalize",
      title: "Collapse repeated whitespace",
      change: {
        path: "src/search.ts",
        header: "@@ -8,3 +8,4 @@",
        lineNumbers: [8, 8],
        lines: [
          { type: "ctx", text: "function normalize(text: string) {" },
          { type: "del", text: "  return text.trim().toLowerCase()" },
          { type: "add", text: '  const q = text.replace(/\\s+/g, " ")' },
          { type: "add", text: "  return q.trim().toLowerCase()" },
          { type: "ctx", text: "}" },
        ],
      },
    },
    {
      id: "regression",
      title: "Cover mixed case and spacing",
      change: {
        path: "src/search.test.ts",
        header: "@@ -12,0 +13,4 @@",
        lineNumbers: [12, 13],
        lines: [
          { type: "add", text: 'it("collapses spaces", () => {' },
          { type: "add", text: '  const q = normalize("Salt   Lake")' },
          { type: "add", text: '  expect(q).toBe("salt lake")' },
          { type: "add", text: "})" },
        ],
      },
    },
  ],
  reply:
    "“Salt   Lake” and “salt lake” now match. All eight search tests pass, including the new mixed-case regression.",
  approval: "Apply search updates",
}

const segments = (tokens: number) => [{ label: "Session", tokens }]
const seed: AgentStudioThread[] = [
  {
    terminal: "$ pnpm test search\nPASS  src/search.test.ts  ·  8 tests passed (1.2s)",
    id: "search",
    projectId: "sodium",
    title: "Fix search spacing",
    updated: "2m",
    branch: "fix/search-spacing",
    scope: "worktree",
    capacity: 64000,
    segments: [{ label: "Repository", tokens: 16200 }, ...segments(2400)],
    issue: "#412",
    activity: { phase: "verifying", label: "Verifying search edge cases", worker: workers[1] },
    turns: [search],
    decisions: {},
  },
  {
    terminal: "$ rg pinned src/picker.ts\n42: const pinned = files.filter(isPinned)",
    id: "recent",
    projectId: "sodium",
    title: "Pin recent files",
    updated: "18m",
    branch: "feat/recent-files",
    scope: "worktree",
    capacity: 64000,
    segments: segments(12400),
    decisions: {},
    turns: [
      {
        id: "recent",
        prompt: "Can we show pinned files first in the file picker?",
        steps: [
          {
            id: "list",
            title: "Inspect the file picker",
            status: "running",
            tool: { name: "Read", detail: "src/picker.ts" },
          },
        ],
        reply: "Checking pinned file order.",
      },
    ],
  },
  {
    terminal: "$ pnpm test toolbar\nPASS  12 tests passed (3.1s)",
    id: "focus",
    projectId: "sodium",
    title: "Audit focus rings",
    updated: "1h",
    branch: "main",
    scope: "local",
    capacity: 64000,
    segments: segments(8600),
    decisions: {},
    turns: [
      {
        id: "focus",
        prompt: "Check keyboard focus on the toolbar.",
        steps: [
          {
            id: "audit",
            title: "Test focus",
            status: "complete",
            tool: { name: "Ran", detail: "pnpm test toolbar", duration: "3.1 s", output: "12 tests passed." },
          },
        ],
        reply: "All focus rings are visible.",
      },
    ],
  },
  {
    terminal: "$ pnpm install\nLockfile is up to date. Done in 620ms.",
    id: "install",
    projectId: "docs",
    title: "Update install guide",
    updated: "24m",
    branch: "docs/quickstart",
    scope: "local",
    capacity: 32000,
    segments: segments(5100),
    decisions: { install: "kept" },
    turns: [
      {
        id: "guide",
        prompt: "Use pnpm in the getting started guide.",
        steps: [
          {
            id: "install",
            title: "Update install command",
            change: {
              path: "docs/start.md",
              header: "@@ -6,1 +6,1 @@",
              lineNumbers: [6, 6],
              lines: [
                { type: "del", text: "npm install" },
                { type: "add", text: "pnpm install" },
              ],
            },
          },
        ],
        reply: "The guide now uses pnpm.",
      },
    ],
  },
  {
    terminal: "$ pnpm check:links\n1 redirect in docs/sidebar.ts",
    id: "links",
    projectId: "docs",
    title: "Fix sidebar links",
    updated: "2h",
    branch: "fix/guide-links",
    scope: "worktree",
    capacity: 32000,
    segments: segments(7400),
    decisions: {},
    turns: [
      {
        id: "links",
        prompt: "Fix the broken link to the theming guide.",
        reasoning: "The guide moved to the foundations section. Linking directly avoids a redirect.",
        elapsed: 5,
        steps: [
          {
            id: "link",
            title: "Update the sidebar",
            change: {
              path: "docs/sidebar.ts",
              header: "@@ -14,1 +14,1 @@",
              lineNumbers: [14, 14],
              lines: [
                { type: "del", text: '  href: "/guides/theme",' },
                { type: "add", text: '  href: "/foundations/theme",' },
              ],
            },
          },
        ],
        reply: "The sidebar still points to the old guide. I’ve updated the link to the new route.",
        approval: "Update the theme link",
      },
    ],
  },
  {
    agent: { provider: "Gemini", model: "4 Neon", elapsed: 0, checksPassed: 0, checksTotal: 0 },
    id: "samples",
    projectId: "docs",
    title: "Check code samples",
    updated: "4m",
    branch: "ci/docs-examples",
    scope: "remote",
    worktree: "/srv/ci/docs-examples",
    capacity: 32000,
    segments: segments(0),
    decisions: {},
    turns: [
      {
        id: "samples",
        prompt: "Check that all the usage examples compile.",
        steps: [{ id: "compile", title: "Compile code samples", status: "pending" }],
        reply: "Compile all 28 examples.",
      },
    ],
  },
  {
    id: "tools",
    projectId: "mcp",
    title: "Trim tool descriptions",
    updated: "4m",
    branch: "docs/tools",
    scope: "worktree",
    capacity: 64000,
    segments: segments(9100),
    decisions: {},
    terminal: "$ pnpm test tools\nPASS  16 tools checked",
    turns: [
      {
        id: "tools",
        prompt: "Make the browser tool descriptions easier to scan.",
        reply: "I shortened the capture description and kept the output format explicit.",
        steps: [
          {
            id: "capture",
            title: "Clarify the capture tool",
            change: {
              path: "src/tools.ts",
              lines: [
                { type: "del", text: 'description: "Take a screenshot of the page"' },
                { type: "add", text: 'description: "Capture the page as a JPEG"' },
              ],
            },
          },
        ],
      },
    ],
  },
  {
    id: "navigation",
    projectId: "guides",
    title: "Audit guide navigation",
    updated: "1h",
    branch: "main",
    scope: "local",
    capacity: 32000,
    segments: segments(6300),
    decisions: {},
    terminal: "$ pnpm test guides\nPASS  18 links checked",
    turns: [
      {
        id: "navigation",
        prompt: "Check every guide in the sidebar.",
        reply: "All 18 guides resolve to published pages.",
        steps: [],
      },
    ],
  },
  {
    id: "spring",
    projectId: "motion",
    title: "Tune spring curves",
    updated: "8m",
    branch: "lab/spring",
    scope: "remote",
    capacity: 96000,
    segments: segments(21100),
    decisions: {},
    terminal: "$ pnpm bench spring\nSettled in 300ms at 60 Hz",
    turns: [
      {
        id: "spring",
        prompt: "Compare the settling times of our switch animations.",
        reply: "The softer curve settles in 300 ms with no visible overshoot.",
        steps: [
          {
            id: "bench",
            title: "Measure settling time",
            status: "complete",
            tool: { name: "Ran", detail: "pnpm bench spring", duration: "2.4 s", output: "18 frames at 60 Hz." },
          },
        ],
      },
    ],
  },
  {
    id: "contrast",
    projectId: "tokens",
    title: "Measure text contrast",
    updated: "2h",
    branch: "main",
    scope: "local",
    capacity: 32000,
    segments: segments(4300),
    decisions: {},
    terminal: "$ pnpm test contrast\nPASS  24 token pairs",
    turns: [
      {
        id: "contrast",
        prompt: "Check the new foreground tokens in both themes.",
        reply: "All 24 text and background pairs passed the contrast check.",
        steps: [],
      },
    ],
  },
]

const initial = seed.map((thread, index): AgentStudioThread => {
  const agent = { ...(thread.agent ?? providers[index % providers.length]) }
  if (thread.id === "recent") agent.checksPassed = 7
  const run = { ...thread, agent }
  return {
    ...run,
    devLog: "$ pnpm dev\n  VITE  ready in 312 ms\n  Local  http://localhost:5173/",
    commits: history(run),
    trace: trace(run),
  }
})

function followUp(
  thread: AgentStudioThread,
  text: string,
  count: number,
  mode: AgentStudioComposer["mode"],
): AgentStudioTurn {
  const turn = thread.turns.length + 1
  if (mode === "goal" && text === starters[1].prompt) {
    return {
      id: `turn-${turn}`,
      prompt: text,
      reasoning:
        "The checkout preview flags one small touch target. Check the mobile button before changing the layout.",
      elapsed: 4,
      steps: [
        {
          id: `measure-${turn}`,
          title: "Inspect the mobile checkout",
          status: "complete",
          tool: { name: "Measure", detail: "Start subscription", output: "336 × 40 px at the mobile breakpoint" },
        },
        {
          id: `resize-${turn}`,
          title: "Increase the button’s minimum height",
          change: {
            path: "src/checkout.css",
            header: "@@ -18,3 +18,3 @@",
            lines: [
              { type: "ctx", text: "#checkout button[type=submit] {" },
              { type: "del", text: "  min-height: 40px;" },
              { type: "add", text: "  min-height: 44px;" },
              { type: "ctx", text: "}" },
            ],
          },
        },
      ],
      reply:
        "The subscription button is 40px tall on mobile. I increased its minimum height to 44px and kept the current spacing.",
      approval: "Update the checkout button",
    }
  }
  if (mode === "plan" && text === starters[2].prompt) {
    return {
      id: `turn-${turn}`,
      prompt: text,
      reasoning: "Compare the same interaction in both adapters to isolate the first difference.",
      steps: [
        { id: `replay-${turn}`, title: "Replay the failed steps in React and Solid" },
        { id: `compare-${turn}`, title: "Compare DOM and agent snapshots at each step" },
        { id: `verify-${turn}`, title: "Run the failing case again with the proposed fix" },
      ],
      reply: "I’ll trace the first mismatched step before proposing a fix.",
    }
  }
  const test = thread.id === "search" || /search|normaliz/i.test(text)
  const path = test ? "src/search.test.ts" : "NOTES.md"
  const query =
    text.match(/"([^"]*)"/)?.[1] ??
    (/blank|empty/i.test(text) ? "   " : /line/i.test(text) ? "Salt\nLake" : "Salt\tLake")
  const cases = new Set([query, `  ${query}  `, query.toUpperCase(), "", "Salt\tLake", "Salt\nLake"])
  const assertions = [...cases].slice(0, count).map((sample) => {
    const expected = sample.trim().replace(/\s+/g, " ").toLowerCase()
    return `  expect(normalize(${JSON.stringify(sample)})).toBe(${JSON.stringify(expected)})`
  })
  const lines = test
    ? [`it("normalizes input, case ${turn}", () => {`, ...assertions, "})"]
    : [
        `- [ ] ${text.replace(/\s+/g, " ")}`,
        "  - [ ] Check the existing behavior",
        "  - [ ] Add coverage",
        "  - [ ] Verify the change",
      ].slice(0, count)
  return {
    id: `turn-${turn}`,
    prompt: text,
    reasoning: test
      ? "A focused regression case can exercise the same normalization path."
      : "A checklist keeps the request and its verification steps together.",
    elapsed: count * 3,
    steps: [
      {
        id: `read-${turn}`,
        title: "Check the current file",
        status: "complete",
        tool: { name: "Read", detail: path, duration: "18 ms", output: `Inspected ${path} on ${thread.branch}.` },
      },
      {
        id: `edit-${turn}`,
        title: test ? "Extend search coverage" : "Record the task",
        change: { path, header: `Turn ${turn}`, lines: lines.map((line) => ({ type: "add", text: line })) },
      },
    ],
    reply: test
      ? `I drafted ${count} more ${count === 1 ? "assertion" : "assertions"} for the search helper.`
      : `I drafted a ${lines.length}-step checklist for this task in NOTES.md.`,
    approval: test ? `Add search test ${turn}` : `Add task ${turn} to the project notes`,
  }
}

export function Example(props: { headingLevel?: 1 | 2 | 3 } = {}) {
  const [threads, setThreads] = createSignal(initial)
  const workspace = createMemo(() => withWorktrees(threads()))
  const [space, setSpace] = createSignal(spaces[0].id)
  const [selected, setSelected] = createSignal<Record<string, string>>({
    core: initial[0].id,
    docs: "tools",
    labs: "spring",
  })
  const [settings, setSettings] = createSignal(preferences)
  const [composer, setComposer] = createSignal(defaults)
  const [skills, setSkills] = createSignal(installed)
  const [servers, setServers] = createSignal(connections)
  const [automations, setAutomations] = createSignal(schedules)
  const select = (id: string) => setSelected((current) => ({ ...current, [space()]: id }))
  const update = (id: string, change: (thread: AgentStudioThread) => Partial<AgentStudioThread>) =>
    setThreads((items) =>
      items.map((thread) => {
        if (thread.id !== id) return thread
        const next = { ...thread, ...change(thread) }
        return { ...next, trace: trace(next) }
      }),
    )

  function createThread(projectId: string, title?: string) {
    const index = threads().length - initial.length + 1
    const id = `${title ? "task" : "draft"}-${index}`
    const parallel = threads().some(
      (item) =>
        item.projectId === projectId &&
        (item.column ? item.column === "running" : item.turns.at(-1)?.steps.some((step) => step.status === "running")),
    )
    const scope =
      settings().isolateThreads && parallel && settings().runtime === "local" ? "worktree" : settings().runtime
    const thread: AgentStudioThread = {
      id,
      projectId,
      title: title ?? `Untitled thread ${index}`,
      updated: "now",
      branch: scope === "worktree" && settings().branchOnDetach ? `codex/${id}` : settings().baseBranch || "main",
      scope,
      capacity: 64000,
      segments: segments(0),
      turns: [],
      decisions: {},
    }
    if (title) {
      thread.column = "queued"
      thread.agent = { ...assignedAgent(composer().model), elapsed: 0, checksPassed: 0, checksTotal: 0 }
      thread.turns = [{ id, prompt: title, reply: "Review the task requirements.", steps: [] }]
    }
    setThreads((items) => [thread, ...items])
    if (!title) select(id)
  }

  return (
    <AgentStudio
      preview={{
        url: "http://localhost:5173/checkout",
        elements,
        defaultTheme: globalThis.document?.documentElement.dataset.theme === "dark" ? "dark" : "light",
      }}
      starters={starters}
      onOpenPR={(id) => update(id, () => ({ pullRequest: "#418" }))}
      headingLevel={props.headingLevel}
      spaces={spaces}
      activeSpaceId={space()}
      onSpaceChange={setSpace}
      projects={projects}
      threads={workspace()}
      activeThreadId={selected()[space()] ?? ""}
      onThreadChange={select}
      settings={settings()}
      onSettingsChange={setSettings}
      models={models}
      composer={composer()}
      onComposerChange={setComposer}
      skills={skills()}
      onSkillChange={(name, enabled) =>
        setSkills((items) => items.map((item) => (item.name === name ? { ...item, enabled } : item)))
      }
      servers={servers()}
      onServerChange={(name, enabled) =>
        setServers((items) => items.map((item) => (item.name === name ? { ...item, enabled } : item)))
      }
      environment="Install dependencies with pnpm install, then build the registry with pnpm registry."
      automations={automations()}
      onAutomationChange={(id, enabled) =>
        setAutomations((items) => items.map((item) => (item.id === id ? { ...item, enabled } : item)))
      }
      onRunAutomation={(id) =>
        setAutomations((items) =>
          items.map((item) => (item.id === id ? { ...item, status: "complete", lastRun: "Passed just now" } : item)),
        )
      }
      onNewAutomation={(schedule) =>
        setAutomations((items) => [
          { ...schedule, id: `schedule-${items.length + 1}`, enabled: true, status: "pending", lastRun: "Never run" },
          ...items,
        ])
      }
      onWorktreeAction={(id, action) =>
        update(id, (thread) => ({
          scope: "local",
          branch: action === "handoff" ? thread.branch : settings().baseBranch || "main",
          terminal: `${thread.terminal ?? ""}\n${action === "handoff" ? "Handed off to local" : "Cleaned up worktree"} · ${thread.branch}`,
        }))
      }
      onNewThread={(projectId) => createThread(projectId)}
      onCreateTask={createThread}
      onMoveTask={(id, column) => update(id, () => ({ column, updated: "now" }))}
      onScopeChange={(id, scope) => update(id, () => ({ scope }))}
      onDecisionsChange={(id, decisions) =>
        update(id, (thread) => ({
          decisions,
          column: undefined,
          activity: thread.turns.some((turn) =>
            turn.steps.some((step) => step.change && !step.committed && !decisions[step.id]),
          )
            ? thread.activity
            : undefined,
        }))
      }
      onCommit={(id, hunkIds) =>
        update(id, (thread) => ({
          updated: "now",
          activity: undefined,
          column: undefined,
          commits: [
            {
              id: `commit-${thread.commits?.length ?? 0}`,
              shortSha: (0xc03d120 + (thread.commits?.length ?? 0)).toString(16),
              message: thread.title,
              author: "You",
              time: "now",
              parents: thread.commits?.length ? [thread.commits[0].id] : [],
              files: thread.turns.flatMap((turn) =>
                turn.steps.flatMap((step) =>
                  hunkIds.includes(step.id) && step.change
                    ? [
                        {
                          path: step.change.path,
                          lines: step.change.lines,
                          lineNumbers:
                            typeof step.change.lineNumbers === "object" ? step.change.lineNumbers : undefined,
                        },
                      ]
                    : [],
                ),
              ),
            },
            ...(thread.commits ?? []),
          ],
          turns: thread.turns.map((turn) => ({
            ...turn,
            steps: turn.steps.map((step) => (hunkIds.includes(step.id) ? { ...step, committed: true } : step)),
          })),
          terminal: `${thread.terminal ?? ""}\n$ git commit\n[${thread.branch}] ${thread.title} · ${hunkIds.length} committed`,
        }))
      }
      onSubmit={(id, text, options) => {
        const count = { quick: 1, balanced: 2, deep: 4 }[options.effort]
        if (options.mode === "plan") setComposer((current) => ({ ...current, mode: "goal" }))
        update(id, (thread) => {
          const turn = followUp(thread, text, count, options.mode)
          const agent = assignedAgent(options.model)
          turn.model = `${agent.provider} · ${agent.model}`
          turn.context = options.context
          const decisions = { ...thread.decisions }
          if (options.mode === "plan") {
            turn.planFirst = true
            turn.steps = turn.steps.map(({ id, title }) => ({ id, title, status: "pending" }))
            if (text !== starters[2].prompt) turn.reply = "I’ll wait for your go-ahead before making these changes."
          } else {
            if (options.permissions !== "approval") {
              for (const step of turn.steps) if (step.change) decisions[step.id] = "kept"
            }
            if (settings().responseStyle === "Concise") turn.reply = "The patch is ready."
            if (settings().responseStyle === "Detailed")
              turn.reply += ` The changes target ${thread.branch} and use the ${options.scope} runtime.`
          }
          const next = {
            ...thread,
            agent,
            column: undefined,
            title: thread.turns.length ? thread.title : text.replace(/\s+/g, " ").slice(0, 42),
            updated: "now",
            turns: [...thread.turns, turn],
            decisions,
            segments: thread.segments.map((segment) =>
              segment.label === "Session"
                ? { ...segment, tokens: segment.tokens + 480 * count + Math.ceil(text.length / 4) }
                : segment,
            ),
          }
          return { ...next, commits: thread.commits ?? history(next) }
        })
      }}
    />
  )
}
