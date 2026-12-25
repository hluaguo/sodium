export type Step = {
  id: string
  name: string
  kind: "input" | "retrieve" | "transform" | "review" | "output"
  instruction: string
}

export type StepRun = { status: "running" | "waiting" | "done" | "error"; output: string }
export type WorkflowRunSnapshot = {
  status: "idle" | "running" | "waiting" | "done" | "error"
  step: string
  results: Record<string, StepRun>
}
export type RunStep = (step: Step, context: { signal: AbortSignal; revision: number }) => string | Promise<string>

export const stepKinds = [
  { value: "input", label: "Start", icon: "M2.5 9.5h3l1 1.5h3l1-1.5h3v3h-11v-3l2-6h7l2 6" },
  { value: "retrieve", label: "Look up", icon: "M7 11.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM10.3 10.3l3.2 3.2" },
  { value: "transform", label: "Write", icon: "M3 13l.6-2.6 7-7 2 2-7 7z" },
  {
    value: "review",
    label: "Ask a person",
    icon: "M8 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM3.5 13.5c.6-2 2.3-3 4.5-3s3.9 1 4.5 3",
  },
  { value: "output", label: "Finish", icon: "M13.5 2.5l-11 4.5 4.5 2 2 4.5z" },
]

export const stepIcon = (kind: Step["kind"]) => stepKinds.find((item) => item.value === kind)?.icon

export function moveStep(items: Step[], id: string, direction: -1 | 1) {
  const index = items.findIndex((item) => item.id === id)
  const target = index + direction
  if (index < 0 || target < 0 || target >= items.length) return items
  const next = [...items]
  ;[next[index], next[target]] = [next[target], next[index]]
  return next
}

export function returnIndex(items: readonly Step[], review: number) {
  const before = items.slice(0, review)
  const writer = before.findLastIndex((item) => item.kind === "transform")
  return writer < 0 ? before.length - 1 : writer
}

export function stepLoops(items: readonly Step[]) {
  return items.flatMap((item, index) => {
    const target = returnIndex(items, index)
    return item.kind === "review" && target >= 0 ? [{ id: item.id, from: index, to: target }] : []
  })
}

export function stepHint(items: readonly Step[], index: number) {
  const step = items[index]
  const target = returnIndex(items, index)
  if (step?.kind === "review" && target >= 0) return `If it is sent back, the run returns to “${items[target].name}”.`
  return index > 0 ? `Receives the result of “${items[index - 1].name}”.` : "The run begins here."
}

export function runMessage(run: WorkflowRunSnapshot, items: readonly Step[]) {
  const name = items.find((item) => item.id === run.step)?.name ?? ""
  if (run.status === "running") return `Running “${name}”`
  if (run.status === "waiting") return `Waiting for you at “${name}”`
  if (run.status === "error") return `Stopped at “${name}”`
  return run.status === "done" ? "Preview finished" : ""
}

export function createWorkflowRun(emit: (snapshot: WorkflowRunSnapshot) => void) {
  let snap: WorkflowRunSnapshot = { status: "idle", step: "", results: {} }
  let controller = new AbortController()
  let steps: Step[] = []
  let runStep: RunStep = () => ""
  let revision = 0

  const set = (status: WorkflowRunSnapshot["status"], step: string, result?: StepRun) => {
    snap = { status, step, results: result ? { ...snap.results, [step]: result } : snap.results }
    emit(snap)
  }

  async function from(start: number) {
    controller.abort()
    controller = new AbortController()
    const { signal } = controller
    const kept = steps.slice(0, start).map((item) => item.id)
    snap = { ...snap, results: Object.fromEntries(Object.entries(snap.results).filter(([id]) => kept.includes(id))) }
    for (const step of steps.slice(start)) {
      if (step.kind === "review") {
        set("waiting", step.id, { status: "waiting", output: "" })
        return
      }
      set("running", step.id, { status: "running", output: "" })
      try {
        const output = await runStep(step, { signal, revision })
        if (signal.aborted) return
        set("running", step.id, { status: "done", output })
      } catch (error) {
        if (signal.aborted) return
        const output = error instanceof Error ? error.message : "This step could not finish."
        set("error", step.id, { status: "error", output })
        return
      }
    }
    set("done", snap.step)
  }

  const waitingIndex = () => (snap.status === "waiting" ? steps.findIndex((item) => item.id === snap.step) : -1)

  return {
    snapshot: () => snap,
    start(items: Step[], run: RunStep) {
      steps = items
      runStep = run
      revision = 0
      void from(0)
    },
    approve() {
      const index = waitingIndex()
      if (index < 0) return
      set("running", snap.step, { status: "done", output: "Approved" })
      void from(index + 1)
    },
    sendBack() {
      const target = returnIndex(steps, waitingIndex())
      if (waitingIndex() < 0 || target < 0) return
      revision += 1
      void from(target)
    },
    reset() {
      controller.abort()
      if (snap.status === "idle") return
      snap = { status: "idle", step: "", results: {} }
      emit(snap)
    },
    destroy: () => controller.abort(),
  }
}
