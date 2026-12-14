export type RunStep = {
  label: string
  kind: "search" | "read" | "compare" | "retry"
}

export type RunTask = {
  id: string
  label: string
  status: "pending" | "running" | "complete" | "error"
  elapsed: number
  steps: readonly RunStep[]
  summary?: string
}

export type ParallelRunData = {
  id: string
  question: string
  phase: "planning" | "running" | "writing" | "complete" | "stopped"
  tasks: readonly RunTask[]
  elapsed: number
  sources: number
  tokens: number
  answer?: string
}

export type ParallelRunProps = {
  run: ParallelRunData
  onStop?: () => void
  onResume?: () => void
  onReplay?: () => void
}

export const runStepPaths = {
  search: "M11 6.5a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM10 10l3.5 3.5",
  read: "M3 2h10v12H3ZM5.5 5h5M5.5 8h5M5.5 11H8",
  compare: "M2 5h11l-3-3M14 11H3l3 3",
  retry: "M2 7a6 6 0 1 1 1.5 5M2 3v4h4",
}

export function runDuration(seconds: number) {
  if (seconds < 60) return seconds.toFixed(1) + "s"
  return Math.floor(seconds / 60) + "m " + Math.floor(seconds % 60) + "s"
}

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 })
export function runMetrics(run: ParallelRunData) {
  return [runDuration(run.elapsed), compact.format(run.sources), compact.format(run.tokens)]
}

export function runState(run: ParallelRunData) {
  if (run.phase === "stopped") return "Stopped"
  if (run.phase === "writing") return "Writing"
  if (run.phase === "complete") return "Complete"
  if (run.phase === "planning") return "Planning"
  const working = run.tasks.filter((task) => task.status === "running").length
  return working ? working + (working === 1 ? " agent active" : " agents active") : "Waiting"
}

export function runControl(props: ParallelRunProps) {
  if (props.run.phase === "complete") return { label: "Replay", action: props.onReplay }
  if (props.run.phase === "stopped") return { label: "Resume", action: props.onResume }
  return { label: "Stop", action: props.onStop }
}
