import { createEffect, createMemo, createSignal, onSettled } from "solid-js"
import { ParallelRun, type ParallelRunData, type RunTask } from "@/components/ui/parallel-run"
import { observeMotion } from "@/lib/sodium-ambient-motion"

const duration = 154
const research: (Omit<RunTask, "status" | "elapsed"> & { start: number; end: number })[] = [
  {
    id: "rooms",
    label: "Compare room acoustics",
    start: 12,
    end: 89,
    steps: [
      { kind: "search", label: "Searching studio directories" },
      { kind: "read", label: "Reading six room reports" },
    ],
    summary: "Alder Sound has the quietest live room.",
  },
  {
    id: "dates",
    label: "Check Friday availability",
    start: 16,
    end: 122,
    steps: [
      { kind: "search", label: "Checking booking calendars" },
      { kind: "compare", label: "Matching evening slots" },
    ],
    summary: "Room B is open from 7 to 11 pm.",
  },
  {
    id: "rates",
    label: "Price a four-hour session",
    start: 20,
    end: 104,
    steps: [
      { kind: "read", label: "Reading rate sheets" },
      { kind: "compare", label: "Adding engineer fees" },
    ],
    summary: "Two studios come in under $500.",
  },
]

function recordingRun(time: number, stopped: boolean, id: number): ParallelRunData {
  const done = time >= duration
  const planning = time < 10
  return {
    id: String(id),
    question: "Which studio should we book for a live trio?",
    phase: done ? "complete" : stopped ? "stopped" : planning ? "planning" : time < 125 ? "running" : "writing",
    elapsed: time / 10,
    sources: Math.min(14, Math.floor(time / 8)),
    tokens: time * 56,
    tasks: planning
      ? []
      : research.map((task) => {
          const retry = task.id === "dates" && time >= 48 && time < 76
          const complete = time >= task.end
          return {
            id: task.id,
            label: task.label,
            status: complete ? "complete" : time < task.start ? "pending" : "running",
            elapsed: Math.max(0, Math.min(task.end, time) - task.start) / 10,
            steps: retry
              ? [task.steps[0]!, { kind: "retry", label: "Calendar busy, retrying" }]
              : task.steps.slice(0, time < task.start ? 0 : time < task.start + 12 ? 1 : 2),
            summary: complete ? task.summary : undefined,
          }
        }),
    answer: done
      ? "Book Room B at Alder Sound for Friday at 7 pm. The $420 rate includes a piano and an engineer."
      : undefined,
  }
}

function watchRun(root: HTMLElement, advance: (ticks: number) => void) {
  let frame = 0
  let last = 0
  function tick(now: number) {
    const ticks = Math.floor((now - last) / 100)
    if (ticks > 0) {
      last += ticks * 100
      advance(ticks)
    }
    frame = requestAnimationFrame(tick)
  }
  const disconnect = observeMotion(root, (visible) => {
    cancelAnimationFrame(frame)
    if (!visible) return
    last = performance.now()
    frame = requestAnimationFrame(tick)
  })
  return () => {
    disconnect()
    cancelAnimationFrame(frame)
  }
}

export function Example() {
  const [time, setTime] = createSignal(34)
  const [stopped, setStopped] = createSignal(true)
  const [id, setId] = createSignal(0)
  const run = createMemo(() => recordingRun(time(), stopped(), id()))
  let root!: HTMLDivElement
  onSettled(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)")
    setStopped(motion.matches)
    const hold = () => {
      if (motion.matches) setStopped(true)
    }
    motion.addEventListener("change", hold)
    return () => motion.removeEventListener("change", hold)
  })
  createEffect(
    () => !stopped() && time() < duration,
    (active) => {
      if (active) return watchRun(root, (ticks) => setTime((value) => Math.min(duration, value + ticks)))
    },
  )
  return (
    <div ref={root} style={{ width: "min(100%, 33rem)", "min-width": 0 }}>
      <ParallelRun
        run={run()}
        onStop={() => setStopped(true)}
        onResume={() => setStopped(false)}
        onReplay={() => {
          setId((value) => value + 1)
          setTime(0)
          setStopped(false)
        }}
      />
    </div>
  )
}
