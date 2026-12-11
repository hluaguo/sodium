"use client"
import { useRef, useState, useId } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectTrigger, SelectContent, SelectItem } from "@/components/ui/select"
import { flipKeyed } from "@/lib/sodium-flip"
import { moveStep, type Step } from "@/lib/sodium-workflow-editor"
import "./block-layout.css"
import "./workflow-editor.css"

export type { Step } from "@/lib/sodium-workflow-editor"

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
}
const kinds = [
  { value: "input", label: "Input" },
  { value: "retrieve", label: "Retrieve" },
  { value: "transform", label: "Transform" },
  { value: "review", label: "Review" },
  { value: "output", label: "Output" },
]

export function WorkflowEditor(props: WorkflowEditorProps = {}) {
  const [items, setItems] = useBlockState(() => props.initialSteps ?? [])
  const [selected, setSelected] = useBlockState(() => props.defaultStep ?? "")
  const [message, setMessage] = useBlockState(() => "")
  const [error, setError] = useBlockState(() => false)
  const [validated, setValidated] = useBlockState(() => false)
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

  const nameInvalid = () => validated() && !current()?.name.trim()
  const instructionInvalid = () => validated() && !current()?.instruction.trim()

  function edit(patch: Partial<Step>) {
    const id = current()?.id
    setItems((old) => old.map((item) => (item.id === id ? { ...item, ...patch } : item)))
    setMessage("")
  }

  function add() {
    let id: string
    do {
      id = "new-" + ++ids.current
    } while (items().some((item) => item.id === id))
    update((old) => [...old, { id, name: "New step", kind: "transform", instruction: "" }])
    setSelected(id)
    setMessage("")
    focus("[aria-label='Step name']")
  }

  function remove() {
    const id = current()?.id
    const next = items()[index() + 1] ?? items()[index() - 1]
    update((old) => old.filter((item) => item.id !== id))
    setSelected(next?.id ?? "")
    focus(next ? "[data-current] [data-step-edit]" : "[data-step-add]")
    setMessage("")
  }

  function reorder(direction: -1 | 1) {
    const id = current()?.id
    const destination = index() + direction
    if (!id || destination < 0 || destination >= items().length) return
    update((old) => moveStep(old, id, direction))
    if (destination === 0 || destination === items().length - 1) focus("[data-current] [data-step-edit]")
    setMessage("")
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
      setMessage("Preview ready · " + list.length + " steps. No external actions executed.")
    }
  }

  return (
    <section ref={root} data-sodium-block="workflow-editor" data-block-shell="" aria-label="Workflow editor">
      <header data-block-topbar="">
        <div data-block-title-group="">
          <h2>{props.title ?? "Workflow"}</h2>
          <span data-block-mono="" data-block-xs="">{`${items().length} steps`}</span>
        </div>
        <div data-block-actions="">
          <Button variant="outline" size="sm" onClick={() => validate("preview")}>
            Preview workflow
          </Button>
          <Button size="sm" onClick={() => validate("save")}>
            Save workflow
          </Button>
        </div>
      </header>

      <div data-block-split="">
        <div data-block-pane="rail-start">
          <div data-block-row="">
            <h3>Steps</h3>
            <Button data-step-add="" variant="outline" size="sm" onClick={add}>
              Add step
            </Button>
          </div>
          <div data-block-list="" data-block-step-list="">
            {items().map((item, idx) => (
              <div data-step-id={item.id} data-current={current()?.id === item.id ? "" : undefined} key={item.id}>
                <Button
                  data-step-edit=""
                  variant="ghost"
                  aria-label={"Edit " + (item.name || "Untitled step")}
                  onClick={() => setSelected(item.id)}
                  onFocus={() => setSelected(item.id)}
                >
                  <span data-block-inline="">
                    <span data-block-step-number="">{idx + 1}</span>
                    <strong>{item.name || "Untitled step"}</strong>
                  </span>
                  <span data-block-mono="" data-block-xs="">
                    {item.kind}
                  </span>
                </Button>
                <div data-step-arrows="">
                  {current()?.id === item.id ? (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        aria-label="Move step up"
                        disabled={index() <= 0}
                        onClick={() => reorder(-1)}
                      >
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 16 16"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M8 12.5v-9M4.5 7L8 3.5 11.5 7" />
                        </svg>
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        aria-label="Move step down"
                        disabled={index() >= items().length - 1}
                        onClick={() => reorder(1)}
                      >
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 16 16"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M8 3.5v9M4.5 9L8 12.5 11.5 9" />
                        </svg>
                      </Button>
                    </>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div data-block-pane="">
          {current() ? (
            <div data-block-inspector="">
              <div data-block-row="">
                <h3>Step settings</h3>
                <div data-block-actions="">
                  <Button size="sm" variant="ghost" onClick={remove}>
                    Remove step
                  </Button>
                </div>
              </div>

              <div data-block-field-grid="">
                <div data-block-field="">
                  <label htmlFor={fieldId + "-name"}>Step name</label>
                  <Input
                    id={fieldId + "-name"}
                    aria-label="Step name"
                    aria-invalid={nameInvalid() || undefined}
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
                    items={kinds}
                    value={current()!.kind}
                    onValueChange={(value) => {
                      if (value) edit({ kind: value as Step["kind"] })
                    }}
                  >
                    <SelectTrigger aria-label="Step type" />
                    <SelectContent>
                      {kinds.map((kind) => (
                        <SelectItem key={kind.value} value={kind.value}>
                          {kind.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div data-block-field="">
                <label htmlFor={fieldId + "-instruction"}>Instruction</label>
                <Textarea
                  id={fieldId + "-instruction"}
                  aria-label="Step instruction"
                  aria-invalid={instructionInvalid() || undefined}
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

              <p data-block-xs="" data-block-mono="">
                {`After: ${index() > 0 ? items()[index() - 1].name : "Start"}`}
              </p>
            </div>
          ) : (
            <p data-block-muted="">Add a step to begin.</p>
          )}
          {message() ? (
            <div data-block-note={error() ? "danger" : "success"}>
              <p
                role="status"
                data-block-danger={error() ? "" : undefined}
                data-block-success={!error() ? "" : undefined}
              >
                {message()}
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  )
}
