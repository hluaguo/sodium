import { createSignal } from "solid-js"
import { RunStatus, type BackgroundRun } from "@/components/ui/run-status"

const initial: BackgroundRun[] = [
  { id: "migrate", title: "Migrate session store", status: "waiting", detail: "Approve the schema change" },
  { id: "audit", title: "Audit token lifetimes", status: "running" },
  { id: "docs", title: "Update auth docs", status: "running" },
  { id: "lint", title: "Fix lint warnings", status: "complete", detail: "14 files changed" },
]

export function Example() {
  const [runs, setRuns] = createSignal(initial)
  return (
    <RunStatus
      runs={runs()}
      onOpenRun={(id) =>
        setRuns((list) =>
          list.map((run) =>
            run.id === id && run.status === "waiting" ? { ...run, status: "running", detail: undefined } : run,
          ),
        )
      }
    />
  )
}
