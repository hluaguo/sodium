import { createMemo, For, Show } from "solid-js"
import { PopoverTrigger } from "@ui-sdk/solid/popover"
import { AnimatedNumber } from "./animated-number"
import { Button } from "./button"
import { Popover, PopoverContent, PopoverTitle } from "./popover"
import { StatusGlyph, type GlyphStatus } from "./status-glyph"
import "./run-status.css"

export type RunState = "running" | "waiting" | "complete" | "error"
export type BackgroundRun = { id: string; title: string; status: RunState; detail?: string }
const order: Record<RunState, number> = { waiting: 0, running: 1, error: 2, complete: 3 }
const glyph: Record<RunState, GlyphStatus> = {
  waiting: "waiting",
  running: "running",
  error: "error",
  complete: "complete",
}
export const runStateLabels: Record<RunState, string> = {
  waiting: "Needs you",
  running: "Running",
  error: "Failed",
  complete: "Done",
}

export function runSummary(runs: BackgroundRun[]) {
  const count = (status: RunState) => runs.filter((run) => run.status === status).length
  const waiting = count("waiting"),
    running = count("running"),
    error = count("error")
  if (waiting) return { tone: "waiting" as const, count: waiting, text: waiting === 1 ? "needs you" : "need you" }
  if (running) return { tone: "running" as const, count: running, text: "running" }
  if (error) return { tone: "error" as const, count: error, text: "failed" }
  return { tone: "complete" as const, count: runs.length, text: "done" }
}

export type RunStatusProps = {
  runs: BackgroundRun[]
  /** Accessible name. Defaults to "Background runs". */
  label?: string
  /** Makes each run a button, for jumping to it. */
  onOpenRun?: (id: string) => void
}

/**
 * Agent work running in the background, in one pill. It tells "working"
 * apart from "waiting on you", and opens to the list of runs.
 */
export function RunStatus(props: RunStatusProps) {
  const summary = createMemo(() => runSummary(props.runs))
  const sorted = createMemo(() => [...props.runs].sort((a, b) => order[a.status] - order[b.status]))
  return (
    <Popover>
      <PopoverTrigger data-sd-run-status="" data-tone={summary().tone} aria-label={props.label ?? "Background runs"}>
        <StatusGlyph status={glyph[summary().tone]} />
        <span data-sd-run-readable="">
          {summary().count} {summary().text}
        </span>
        <span data-sd-run-summary="" aria-hidden="true">
          <AnimatedNumber value={summary().count} /> {summary().text}
        </span>
      </PopoverTrigger>
      <PopoverContent data-sd-run-content="">
        <PopoverTitle>{props.label ?? "Background runs"}</PopoverTitle>
        <ul data-sd-run-list="">
          <For each={sorted()}>
            {(run) => {
              const body = () => (
                <>
                  <StatusGlyph status={glyph[run.status]} />
                  <span data-sd-run-copy="">
                    <span>{run.title}</span>
                    <small>{run.detail ?? runStateLabels[run.status]}</small>
                  </span>
                </>
              )
              return (
                <li data-status={run.status}>
                  <Show when={props.onOpenRun} fallback={<div data-sd-run-row="">{body()}</div>}>
                    <Button
                      variant="ghost"
                      data-sd-run-row=""
                      aria-label={run.title}
                      onClick={() => props.onOpenRun?.(run.id)}
                    >
                      {body()}
                    </Button>
                  </Show>
                </li>
              )
            }}
          </For>
        </ul>
      </PopoverContent>
    </Popover>
  )
}
