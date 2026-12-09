/** All values in the bundled demo data are fictional. Production integrations replace these fixtures. */
export const models = [
  { value: "swift", label: "Swift", description: "Quick drafts and routine tasks", mark: "S" },
  { value: "atlas", label: "Atlas", description: "Balanced analysis", mark: "A" },
  { value: "deep", label: "Deep", description: "Thorough reasoning", mark: "D" },
]

export const people = [
  { value: "brief.md", label: "brief.md" },
  { value: "notes.md", label: "notes.md" },
  { value: "plan.md", label: "plan.md" },
]

export const promptStarters = [
  { label: "Summarize milestones", text: "Summarize the latest milestones from ", file: "brief.md" },
  { label: "List delivery risks", text: "List outstanding risks and blockers from ", file: "notes.md" },
  { label: "Draft release checklist", text: "Turn the steps into a release checklist from ", file: "plan.md" },
]

export type TraceSpan = { value: string; label: string; start: number; duration: number; children?: TraceSpan[] }
export const trace: TraceSpan[] = [
  { value: "plan", label: "Plan request", start: 0, duration: 240 },
  {
    value: "retrieve",
    label: "Retrieve context",
    start: 240,
    duration: 720,
    children: [
      { value: "search", label: "Search index", start: 280, duration: 320 },
      { value: "read", label: "Read sources", start: 640, duration: 280 },
    ],
  },
  { value: "review", label: "Review changes", start: 960, duration: 320 },
  { value: "compose", label: "Compose response", start: 1280, duration: 520 },
]

export const traceDetails: Record<string, string> = {
  plan: "Prepared a three-step outline for the weekly report.",
  retrieve: "Located 8 matching project notes and reference documents.",
  search: "Matched the current project and its latest milestones.",
  read: "Read the selected reference documents.",
  review: "The draft is ready. Review the proposed changes before continuing.",
  compose: "Compose and format the approved report.",
}

export const traceMeta: Record<string, [string, string][]> = {
  plan: [
    ["Tokens", "1.1K"],
    ["Outline", "milestones, risks, next actions"],
  ],
  retrieve: [
    ["Tokens", "4.6K"],
    ["Matches", "8 documents · 62% cache hit"],
  ],
  search: [
    ["Tokens", "0.8K"],
    ["Query", "weekly milestones brief.md"],
  ],
  read: [
    ["Tokens", "3.8K"],
    ["Sources", "brief.md, notes.md, plan.md"],
  ],
  review: [
    ["Target", "weekly-report.md"],
    ["Diff", "+24 −4 lines"],
  ],
  compose: [
    ["Tokens", "1.5K"],
    ["Format", "markdown summary"],
  ],
}

export const files = [
  {
    value: "project",
    label: "project",
    children: [
      { value: "brief.md", label: "brief.md" },
      { value: "notes.md", label: "notes.md" },
      { value: "plan.md", label: "plan.md" },
    ],
  },
  { value: "report.md", label: "report.md" },
]

export const fileText: Record<string, string> = {
  "brief.md":
    "Project brief\n\nPrepare a concise weekly summary covering completed work, outstanding risks, and the next three actions.",
  "notes.md": "Meeting notes\n\nDesign review complete. Documentation and final checks remain.",
  "plan.md": "Release plan\n\n1. Review draft\n2. Confirm changes\n3. Publish report",
  "report.md": "Weekly report\n\nDraft pending review.",
}

export type Decision = "pending" | "approved" | "rejected"
export type Request = {
  id: string
  title: string
  actor: string
  time: string
  detail: string
  consequences: string
  state: Decision
  target?: string
  scope?: string
}

export const requests: Request[] = [
  {
    id: "AR-104",
    title: "Publish weekly report",
    actor: "Report assistant",
    time: "2m ago",
    detail: "Publish the reviewed weekly report to the team workspace.",
    consequences: "The draft will become visible to the project team.",
    state: "pending",
    target: "workspace/weekly-report.md",
    scope: "12 team members",
  },
  {
    id: "AR-103",
    title: "Update project notes",
    actor: "Research assistant",
    time: "12m ago",
    detail: "Replace outdated notes with the reviewed summary.",
    consequences: "One project document will be updated.",
    state: "pending",
    target: "project/notes.md",
    scope: "1 document · +18 −6 lines",
  },
  {
    id: "AR-102",
    title: "Create release checklist",
    actor: "Planning assistant",
    time: "1h ago",
    detail: "Create a checklist with five release tasks.",
    consequences: "Five draft tasks will be created.",
    state: "approved",
    target: "releases/v1.5-checklist",
    scope: "5 draft tasks",
  },
  {
    id: "AR-101",
    title: "Archive old draft",
    actor: "Report assistant",
    time: "Yesterday",
    detail: "Archive a superseded draft.",
    consequences: "The old draft will be moved to the archive.",
    state: "rejected",
    target: "archive/weekly-draft-v1.md",
    scope: "1 file",
  },
]

export type EvalCase = {
  id: string
  name: string
  baseline: number
  candidate: number
  review: "pending" | "pass" | "fail"
  detail: string
  baselineOutput?: string
  candidateOutput?: string
}

export const cases: EvalCase[] = [
  {
    id: "EV-01",
    name: "Summarize project notes",
    baseline: 82,
    candidate: 96,
    review: "pending",
    detail: "The candidate preserves key dates and action items.",
    baselineOutput: "Design review finished. Remaining work includes docs.",
    candidateOutput: "Design review completed Dec 6. Next: finalize docs, run final QA checks, publish weekly summary.",
  },
  {
    id: "EV-02",
    name: "Extract milestones",
    baseline: 90,
    candidate: 94,
    review: "pass",
    detail: "All five milestones match the reference.",
    baselineOutput: "4 of 5 milestones captured; omitted Q4 handoff date.",
    candidateOutput: "5 of 5 milestones extracted with owners and target dates.",
  },
  {
    id: "EV-03",
    name: "Format weekly report",
    baseline: 78,
    candidate: 92,
    review: "pending",
    detail: "The report follows the required structure.",
    baselineOutput: "Single paragraph summary without risk or action sections.",
    candidateOutput: "Structured into Completed Work, Outstanding Risks, and Next Three Actions.",
  },
  {
    id: "EV-04",
    name: "Handle missing context",
    baseline: 88,
    candidate: 72,
    review: "fail",
    detail: "The candidate needs to ask for clarification.",
    baselineOutput: "Asked which milestone quarter to summarize before drafting.",
    candidateOutput: "Assumed Q4 dates without confirming missing source file.",
  },
  {
    id: "EV-05",
    name: "Cite source documents",
    baseline: 84,
    candidate: 98,
    review: "pending",
    detail: "All citations correspond to the supplied sources.",
    baselineOutput: "Mentioned project brief without linking specific files.",
    candidateOutput: "Inline citations verified against brief.md, notes.md, and plan.md.",
  },
]

export type FieldValues = { reference: string; vendor: string; date: string; total: string }
export type DocumentRecord = { id: string; name: string; text: string; fields: FieldValues; validated: boolean }

export const documents: DocumentRecord[] = [
  {
    id: "doc-1",
    name: "invoice-1042.pdf",
    text: "INVOICE\n\nNorthstar Studio\nInvoice #1042\nIssued: 2026-12-01\n\nDesign services        $1,200.00\n\nTotal due             $1,200.00",
    fields: { reference: "1042", vendor: "Northstar Studio", date: "2026-12-01", total: "1200.00" },
    validated: false,
  },
  {
    id: "doc-2",
    name: "invoice-1043.pdf",
    text: "INVOICE\n\nFieldwork Labs\nInvoice #1043\nIssued: 2026-12-03\n\nResearch services       $380.00\n\nTotal due               $380.00",
    fields: { reference: "1043", vendor: "Fieldwork Labs", date: "2026-12-03", total: "380.00" },
    validated: false,
  },
]

export type UsageDay = { date: string; tokens: number }

// One dated daily series; each period is a trailing slice of the same history.
const dailyUsage: UsageDay[] = [
  61, 75, 83, 68, 92, 84, 58, 67, 102, 94, 87, 78, 95, 72, 310, 105, 98, 81, 66, 94, 82, 79, 125, 82, 90, 96, 102, 108,
  88, 118,
].map((tokens, index) => ({
  date: new Date(Date.UTC(2026, 10, 7 + index)).toISOString().slice(0, 10),
  tokens: tokens * 1000,
}))

export function usageDate(date: string) {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(date))
}

export function usageHistory(series: readonly UsageDay[]) {
  const peak = series.reduce<UsageDay | undefined>(
    (best, day) => (!best || day.tokens > best.tokens ? day : best),
    undefined,
  )
  const ticks = Array.from(
    new Set(
      Array.from({ length: Math.min(4, series.length) }, (_, i) =>
        Math.round((i * (series.length - 1)) / Math.max(1, Math.min(4, series.length) - 1)),
      ),
    ),
  ).map((index) => usageDate(series[index].date))
  return {
    peak,
    peakLabel: peak ? usageDate(peak.date) + " · " + compact(peak.tokens) : "—",
    ticks,
    percent: (tokens: number) => (peak?.tokens ? (tokens / peak.tokens) * 100 : 0),
  }
}

export const usage = {
  "7": {
    tokens: 684000,
    cost: 12.48,
    runs: 1284,
    quota: 1000000,
    series: dailyUsage.slice(-7),
    breakdown: [
      { label: "Swift", tokens: 220000, cost: 2.12 },
      { label: "Atlas", tokens: 352000, cost: 6.72 },
      { label: "Deep", tokens: 112000, cost: 3.64 },
    ],
  },
  "30": {
    tokens: 2840000,
    cost: 49.62,
    runs: 4920,
    quota: 4000000,
    series: dailyUsage,
    breakdown: [
      { label: "Swift", tokens: 940000, cost: 8.4 },
      { label: "Atlas", tokens: 1500000, cost: 29.22 },
      { label: "Deep", tokens: 400000, cost: 12.0 },
    ],
  },
}

export type Step = {
  id: string
  name: string
  kind: "input" | "retrieve" | "transform" | "review" | "output"
  instruction: string
}
export const steps: Step[] = [
  { id: "step-1", name: "Receive request", kind: "input", instruction: "Accept the request and project reference." },
  { id: "step-2", name: "Retrieve context", kind: "retrieve", instruction: "Load related project notes." },
  { id: "step-3", name: "Prepare summary", kind: "transform", instruction: "Draft a concise weekly summary." },
  { id: "step-4", name: "Review draft", kind: "review", instruction: "Request human review." },
  { id: "step-5", name: "Return report", kind: "output", instruction: "Return the approved report." },
]

export function moveStep(items: Step[], id: string, direction: -1 | 1) {
  const index = items.findIndex((item) => item.id === id)
  const target = index + direction
  if (index < 0 || target < 0 || target >= items.length) return items
  const next = [...items]
  ;[next[index], next[target]] = [next[target], next[index]]
  return next
}

export function validFields(fields: FieldValues) {
  const date = new Date(fields.date + "T00:00:00Z")
  return !!(
    fields.reference.trim() &&
    fields.vendor.trim() &&
    /^\d{4}-\d{2}-\d{2}$/.test(fields.date) &&
    Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === fields.date &&
    fields.total.trim() &&
    Number.isFinite(Number(fields.total)) &&
    Number(fields.total) >= 0
  )
}

export const compact = (value: number) =>
  new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(value)
export const money = (value: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value)

export function downloadFile(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const link = document.createElement("a")
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function sampleReply(signal: AbortSignal): Promise<string> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new Error("Run stopped"))
      return
    }
    const stop = () => {
      clearTimeout(timer)
      reject(new Error("Run stopped"))
    }
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", stop)
      resolve(
        "Draft prepared. Review the project milestones, outstanding risks, and next three actions before publishing.",
      )
    }, 1400)
    signal.addEventListener("abort", stop, { once: true })
  })
}
