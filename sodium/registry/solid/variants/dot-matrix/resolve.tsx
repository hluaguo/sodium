import { createSignal } from "solid-js"
import { Button } from "@/components/ui/button"
import { DotMatrix, type DotMatrixStatus } from "@/components/ui/dot-matrix"

const labels: Record<DotMatrixStatus, string> = {
  loading: "Running checks",
  success: "All 12 checks passed",
  error: "2 of 12 checks failed",
}

function Example() {
  const [status, setStatus] = createSignal<DotMatrixStatus>("success")
  const [runs, setRuns] = createSignal(0)
  const run = () =>
    new Promise<void>((resolve) => {
      setStatus("loading")
      setTimeout(() => {
        const next = runs() + 1
        setRuns(next)
        setStatus(next % 2 === 1 ? "error" : "success")
        resolve()
      }, 1800)
    })
  return (
    <div style={{ display: "grid", gap: "1.5rem", "justify-items": "center" }}>
      <div style={{ display: "flex", gap: "0.75rem", "align-items": "center", "font-size": "var(--sd-text-sm)" }}>
        <DotMatrix pattern="sweep" status={status()} decorative />
        <span role="status" style={{ "font-weight": "500" }}>
          {labels[status()]}
        </span>
      </div>
      <Button variant="outline" size="sm" onClick={run}>
        Run checks
      </Button>
    </div>
  )
}

export { Example }
