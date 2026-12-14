"use client"
import { useState } from "react"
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
  const [expanded, setExpanded] = useState<boolean>()
  const open = props.task.steps.length > 0 && (expanded ?? props.task.status !== "complete")
  const glyph = props.stopped && props.task.status === "running" ? "pending" : props.task.status
  return (
    <li data-sd-run-branch="" data-state={props.task.status}>
      <Collapsible open={open} disabled={!props.task.steps.length} onOpenChange={(next) => setExpanded(next)}>
        <CollapsibleTrigger
          aria-label={props.task.label}
          aria-description={props.task.status + ", " + runDuration(props.task.elapsed)}
        >
          <StatusGlyph status={glyph} />
          <span>{props.task.label}</span>
          <span data-sd-run-time="">{runDuration(props.task.elapsed)}</span>
        </CollapsibleTrigger>
        <CollapsiblePanel>
          <ul data-sd-run-steps="">
            {props.task.steps.map((step, index) => (
              <li key={index} data-kind={step.kind}>
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d={runStepPaths[step.kind]} />
                </svg>
                <span>{step.label}</span>
              </li>
            ))}
          </ul>
        </CollapsiblePanel>
      </Collapsible>
      {props.task.summary && <p data-sd-run-summary="">{props.task.summary}</p>}
    </li>
  )
}

export function ParallelRun(props: ParallelRunProps) {
  const metrics = runMetrics(props.run)
  const control = runControl(props)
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
      <div data-sd-run-track="" role="region" aria-label="Research steps" tabIndex={0}>
        <div data-sd-run-question="">
          <strong>{props.run.question}</strong>
          {props.run.answer && <p data-sd-run-answer="">{props.run.answer}</p>}
          {(props.run.phase === "writing" || props.run.phase === "planning") && (
            <div data-sd-run-writing="">
              <StatusGlyph status="running" />
              <strong>{props.run.phase === "writing" ? "Writing the answer" : "Planning the research"}</strong>
            </div>
          )}
        </div>
        <ul data-sd-run-tree="">
          {props.run.tasks.map((task) => (
            <RunBranch
              key={JSON.stringify([props.run.id, task.id])}
              task={task}
              stopped={props.run.phase === "stopped"}
            />
          ))}
        </ul>
      </div>
      <footer data-sd-run-footer="">
        <dl>
          {["Time", "Sources", "Tokens"].map((label, index) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{metrics[index]}</dd>
            </div>
          ))}
        </dl>
        {control.action && (
          <Button onClick={() => control.action?.()}>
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
            {control.label}
          </Button>
        )}
      </footer>
    </section>
  )
}
