import { createMemo, createSignal, For, Show } from "solid-js"
import {
  runControl,
  runDuration,
  runMetrics,
  runState,
  runStepPaths,
  type ParallelRunProps,
  type RunTask,
} from "@/lib/sodium-parallel-run"
import { Button } from "./button"
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "./collapsible"
import { StatusGlyph } from "./status-glyph"
import { StatusIndicator } from "./status-indicator"
import "./block-layout.css"
import "./parallel-run.css"

export type { ParallelRunData, ParallelRunProps, RunStep, RunTask } from "@/lib/sodium-parallel-run"

function RunBranch(props: { task: RunTask; stopped: boolean }) {
  const [expanded, setExpanded] = createSignal<boolean>()
  const open = () => props.task.steps.length > 0 && (expanded() ?? props.task.status !== "complete")
  const glyph = () => (props.stopped && props.task.status === "running" ? "pending" : props.task.status)
  return (
    <li data-sd-run-branch="" data-state={props.task.status}>
      <Collapsible open={open()} disabled={!props.task.steps.length} onOpenChange={(next) => setExpanded(next)}>
        <CollapsibleTrigger
          aria-label={props.task.label}
          aria-description={props.task.status + ", " + runDuration(props.task.elapsed)}
        >
          <StatusGlyph status={glyph()} />
          <span>{props.task.label}</span>
          <span data-sd-run-time="">{runDuration(props.task.elapsed)}</span>
        </CollapsibleTrigger>
        <CollapsiblePanel>
          <ul data-sd-run-steps="">
            <For each={props.task.steps} keyed={false}>
              {(step) => (
                <li data-kind={step().kind}>
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d={runStepPaths[step().kind]} />
                  </svg>
                  <span>{step().label}</span>
                </li>
              )}
            </For>
          </ul>
        </CollapsiblePanel>
      </Collapsible>
      <Show when={props.task.summary}>
        <p data-sd-run-summary="">{props.task.summary}</p>
      </Show>
    </li>
  )
}

export function ParallelRun(props: ParallelRunProps) {
  const metrics = createMemo(() => runMetrics(props.run))
  const control = () => runControl(props)
  return (
    <section
      data-sodium-block="parallel-run"
      data-block-shell=""
      data-phase={props.run.phase}
      aria-label="Research run"
    >
      <header data-block-topbar="">
        <h2 data-slot="run-title">Research run</h2>
        <StatusIndicator
          status={props.run.phase === "complete" ? "success" : props.run.phase === "stopped" ? "idle" : "running"}
          label={runState(props.run)}
        />
      </header>
      <div data-sd-run-track="" role="region" aria-label="Research steps" tabindex={0}>
        <div data-sd-run-question="">
          <strong>{props.run.question}</strong>
          <Show when={props.run.answer}>
            <p data-sd-run-answer="">{props.run.answer}</p>
          </Show>
          <Show when={props.run.phase === "writing" || props.run.phase === "planning"}>
            <div data-sd-run-writing="">
              <StatusGlyph status="running" />
              <strong>{props.run.phase === "writing" ? "Writing the answer" : "Planning the research"}</strong>
            </div>
          </Show>
        </div>
        <ul data-sd-run-tree="">
          <For each={props.run.tasks} keyed={(task) => JSON.stringify([props.run.id, task.id])}>
            {(task) => <RunBranch task={task()} stopped={props.run.phase === "stopped"} />}
          </For>
        </ul>
      </div>
      <footer data-sd-run-footer="">
        <dl>
          <For each={["Time", "Sources", "Tokens"]}>
            {(label, index) => (
              <div>
                <dt>{label}</dt>
                <dd>{metrics()[index()]}</dd>
              </div>
            )}
          </For>
        </dl>
        <Show when={!!control().action}>
          <Button onClick={() => control().action?.()}>
            <svg data-sd-run-control="" viewBox="0 0 16 16" aria-hidden="true">
              <path
                d={
                  props.run.phase === "complete"
                    ? "M2 3v4h4M2 7a6 6 0 1 1 1 4"
                    : props.run.phase === "stopped"
                      ? "M4 3l8 5-8 5Z"
                      : "M4 4h8v8H4z"
                }
              />
            </svg>
            {control().label}
          </Button>
        </Show>
      </footer>
    </section>
  )
}
