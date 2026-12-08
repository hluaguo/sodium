import { createSignal, onSettled } from "solid-js"
import { Plan, type PlanStep } from "@/components/ui/plan"

const initial: PlanStep[] = [
  { id: "reproduce", title: "Reproduce the expired-session bug", detail: "Advance the fake clock past 30 minutes" },
  { id: "fix", title: "Refresh the token before it expires" },
  { id: "tests", title: "Add a regression test" },
  { id: "docs", title: "Note the change in the changelog" },
]

export function Example() {
  const [steps, setSteps] = createSignal(initial)
  const [running, setRunning] = createSignal(false)
  let timer: ReturnType<typeof setInterval> | undefined
  onSettled(() => () => clearInterval(timer))
  const run = (ids: string[]) => {
    const order = ids.map((id) => initial.find((step) => step.id === id)!)
    let index = 0
    setRunning(true)
    const tick = () => {
      setSteps(
        order.map((step, i) => ({ ...step, status: i < index ? "complete" : i === index ? "running" : "pending" })),
      )
      if (index++ >= order.length) clearInterval(timer)
    }
    tick()
    timer = setInterval(tick, 1100)
  }
  return (
    <div style={{ width: "min(100%, 26rem)", "min-width": "0" }}>
      <Plan steps={steps()} editable={!running()} onRun={run} />
    </div>
  )
}
