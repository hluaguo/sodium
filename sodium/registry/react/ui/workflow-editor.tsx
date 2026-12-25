"use client"
import { useEffect, useId, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectTrigger, SelectContent, SelectItem } from "@/components/ui/select"
import { flipKeyed } from "@/lib/sodium-flip"
import {
  createWorkflowRun,
  moveStep,
  runMessage,
  stepHint,
  stepIcon,
  stepKinds,
  stepLoops,
  type RunStep,
  type Step,
  type WorkflowRunSnapshot,
} from "@/lib/sodium-workflow-editor"
import "./block-layout.css"
import "./workflow-editor.css"

export type { RunStep, Step } from "@/lib/sodium-workflow-editor"

function useBlockState<T>(initial: () => T) {
  const [value, set] = useState(initial)
  return [() => value, set] as const
}

export type WorkflowEditorProps = {
  title?: string
  defaultStep?: string
  initialSteps?: Step[]
  onSave?: (steps: Step[]) => void
  onPreview?: (steps: Step[]) => void
  runStep?: RunStep
}
const icon = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const

export function WorkflowEditor(props: WorkflowEditorProps = {}) {
  const [items, setItems] = useBlockState(() => props.initialSteps ?? [])
  const [selected, setSelected] = useBlockState(() => props.defaultStep ?? "")
  const [message, setMessage] = useBlockState(() => "")
  const [error, setError] = useBlockState(() => false)
  const [validated, setValidated] = useBlockState(() => false)
  const [view, setView] = useBlockState<"flow" | "step">(() => "flow")
  const [run, setRun] = useBlockState<WorkflowRunSnapshot>(() => ({ status: "idle", step: "", results: {} }))
  const [runner] = useState(() => createWorkflowRun((next) => setRun(next)))
  useEffect(() => runner.destroy, [runner])
  const fieldId = useId()
  const root = useRef<HTMLElement>(null)
  const focus = (selector: string) =>
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(selector)?.focus())
  const update = (change: (old: Step[]) => Step[]) =>
    flipKeyed(root.current, "[data-step-id]", "data-step-id", () => {
      setItems(change)
      return true
    })
  const ids = useRef(0)

  const current = () => items().find((item) => item.id === selected()) ?? items()[0]
  const index = () => items().findIndex((item) => item.id === current()?.id)

  const active = () => run().status === "running" || run().status === "waiting"
  const status = () => message() || runMessage(run(), items()) || `${items().length} steps`

  function changed() {
    setMessage("")
    runner.reset()
  }

  function open(id: string) {
    setSelected(id)
    setView("step")
    focus("[data-step-back]")
  }

  function back() {
    setView("flow")
    focus("[data-current] [data-step-edit]")
  }

  function review(action: "approve" | "sendBack") {
    setSelected(run().step)
    runner[action]()
    focus("[data-current] [data-step-edit]")
  }

  const nameInvalid = () => validated() && !current()?.name.trim()
  const instructionInvalid = () => validated() && !current()?.instruction.trim()

  function edit(patch: Partial<Step>) {
    const id = current()?.id
    setItems((old) => old.map((item) => (item.id === id ? { ...item, ...patch } : item)))
    changed()
  }

  function add() {
    let id: string
    do {
      id = "new-" + ++ids.current
    } while (items().some((item) => item.id === id))
    update((old) => [...old, { id, name: "New step", kind: "transform", instruction: "" }])
    setSelected(id)
    setView("step")
    changed()
    focus("[aria-label='Step name']")
  }

  function remove() {
    const id = current()?.id
    const next = items()[index() + 1] ?? items()[index() - 1]
    update((old) => old.filter((item) => item.id !== id))
    setSelected(next?.id ?? "")
    setView("flow")
    focus(next ? "[data-current] [data-step-edit]" : "[data-step-add]")
    changed()
  }

  function reorder(direction: -1 | 1) {
    const id = current()?.id
    const destination = index() + direction
    if (!id || destination < 0 || destination >= items().length) return
    update((old) => moveStep(old, id, direction))
    if (destination === 0 || destination === items().length - 1) focus("[data-current] [data-step-edit]")
    changed()
  }

  function validate(action: "save" | "preview") {
    const list = items()
    const invalid = list.find((item) => !item.name.trim() || !item.instruction.trim())
    setValidated(true)
    if (!list.length || invalid) {
      setError(true)
      setMessage(list.length ? "" : "Add at least one step before continuing.")
      if (invalid) {
        setSelected(invalid.id)
        setView("step")
        focus(invalid.name.trim() ? "[aria-label='Step instruction']" : "[aria-label='Step name']")
      } else focus("[data-step-add]")
      return
    }
    setError(false)
    if (action === "save") {
      props.onSave?.(list)
      setMessage("Workflow saved.")
    } else {
      props.onPreview?.(list)
      setView("flow")
      setMessage(props.runStep ? "" : `Ready to run, ${list.length} steps`)
      if (props.runStep) runner.start(list, props.runStep)
    }
  }

  return (
    <section
      ref={root}
      data-sodium-block="workflow-editor"
      data-block-shell=""
      data-view={view()}
      aria-label="Workflow editor"
    >
      <header data-block-topbar="">
        <div data-step-heading="">
          <h2>{props.title ?? "Workflow"}</h2>
          <p role="status" data-block-danger={error() ? "" : undefined}>
            {status()}
          </p>
        </div>
        <div data-block-actions="">
          <Button variant="outline" size="sm" onClick={() => (active() ? runner.reset() : validate("preview"))}>
            {active() ? "Stop preview" : "Preview workflow"}
          </Button>
          <Button size="sm" onClick={() => validate("save")}>
            Save workflow
          </Button>
        </div>
      </header>
      <div data-step-panes="">
        <div data-step-flow="">
          <div data-block-step-list="" data-loops={stepLoops(items()).length ? "" : undefined}>
            {items().map((entry) => {
              const item = () => entry
              return (
                <div
                  key={item().id}
                  data-step-id={item().id}
                  data-current={current()?.id === item().id ? "" : undefined}
                  data-run={run().results[item().id]?.status}
                >
                  <Button
                    data-step-edit=""
                    variant="ghost"
                    aria-label={"Edit " + (item().name || "Untitled step")}
                    onClick={() => open(item().id)}
                    onFocus={() => setSelected(item().id)}
                  >
                    <span data-step-icon="">
                      <svg viewBox="0 0 16 16" {...icon}>
                        <path d={stepIcon(item().kind)} />
                      </svg>
                    </span>
                    <span data-step-text="">
                      <strong>{item().name || "Untitled step"}</strong>
                      <span>{item().instruction || "No instruction yet"}</span>
                    </span>
                  </Button>
                  <div data-step-arrows="">
                    {current()?.id === item().id ? (
                      <>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label="Move step up"
                          disabled={index() <= 0}
                          onClick={() => reorder(-1)}
                        >
                          <svg viewBox="0 0 16 16" {...icon}>
                            <path d="M8 12.5v-9M4.5 7L8 3.5 11.5 7" />
                          </svg>
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label="Move step down"
                          disabled={index() >= items().length - 1}
                          onClick={() => reorder(1)}
                        >
                          <svg viewBox="0 0 16 16" {...icon}>
                            <path d="M8 3.5v9M4.5 9L8 12.5 11.5 9" />
                          </svg>
                        </Button>
                      </>
                    ) : null}
                  </div>
                  {run().results[item().id]?.output ? (
                    <p data-step-output="">{run().results[item().id]?.output}</p>
                  ) : null}
                  {run().results[item().id]?.status === "waiting" ? (
                    <div data-step-review="">
                      <Button size="sm" onClick={() => review("approve")}>
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={!stepLoops(items()).some((loop) => loop.id === item().id)}
                        onClick={() => review("sendBack")}
                      >
                        Send back
                      </Button>
                    </div>
                  ) : null}
                </div>
              )
            })}
            {stepLoops(items()).map((loop) => (
              <span
                key={loop.id}
                data-step-loop=""
                aria-hidden="true"
                style={{ gridRow: `${loop.to + 1} / ${loop.from + 1}` }}
              >
                <svg viewBox="0 0 8 8" {...icon}>
                  <path d="M5 1.5 2.5 4 5 6.5" />
                </svg>
              </span>
            ))}
          </div>
          <Button data-step-add="" variant="ghost" size="sm" onClick={add}>
            <svg viewBox="0 0 16 16" {...icon}>
              <path d="M8 3.5v9M3.5 8h9" />
            </svg>
            Add step
          </Button>
        </div>
        <div data-step-settings="">
          {current() ? (
            <div data-block-inspector="">
              <div data-block-row="">
                <Button data-step-back="" size="sm" variant="ghost" onClick={back}>
                  <svg viewBox="0 0 16 16" {...icon}>
                    <path d="M9.5 3.5 5 8l4.5 4.5" />
                  </svg>
                  All steps
                </Button>
                <h3>Step settings</h3>
                <Button size="sm" variant="ghost" onClick={remove}>
                  Remove step
                </Button>
              </div>
              <div data-block-field="">
                <label htmlFor={fieldId + "-name"}>Step name</label>
                <Input
                  id={fieldId + "-name"}
                  aria-label="Step name"
                  aria-invalid={nameInvalid() ? "true" : undefined}
                  aria-describedby={nameInvalid() ? fieldId + "-name-error" : undefined}
                  value={current()!.name}
                  onValueChange={(name) => edit({ name })}
                />
                {nameInvalid() ? (
                  <p data-block-xs="" data-block-danger="" id={fieldId + "-name-error"}>
                    Enter a step name.
                  </p>
                ) : null}
              </div>
              <div data-block-field="">
                <label>Step type</label>
                <Select
                  items={stepKinds}
                  value={current()!.kind}
                  onValueChange={(value) => {
                    if (value) edit({ kind: value as Step["kind"] })
                  }}
                >
                  <SelectTrigger aria-label="Step type" />
                  <SelectContent>
                    {stepKinds.map((kind) => (
                      <SelectItem key={kind.value} value={kind.value}>
                        {kind.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div data-block-field="">
                <label htmlFor={fieldId + "-instruction"}>Instruction</label>
                <Textarea
                  id={fieldId + "-instruction"}
                  aria-label="Step instruction"
                  aria-invalid={instructionInvalid() ? "true" : undefined}
                  aria-describedby={instructionInvalid() ? fieldId + "-instruction-error" : undefined}
                  value={current()!.instruction}
                  onValueChange={(instruction) => edit({ instruction })}
                  rows={4}
                />
                {instructionInvalid() ? (
                  <p data-block-xs="" data-block-danger="" id={fieldId + "-instruction-error"}>
                    Enter an instruction.
                  </p>
                ) : null}
              </div>
              <p data-block-xs="" data-block-muted="">
                {stepHint(items(), index())}
              </p>
            </div>
          ) : (
            <p data-block-muted="">Add a step to begin.</p>
          )}
        </div>
      </div>
    </section>
  )
}
