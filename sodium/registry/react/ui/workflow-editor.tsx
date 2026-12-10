"use client"
import { useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectTrigger, SelectContent, SelectItem } from "@/components/ui/select"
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
  const ids = useRef(0)

  const current = () => items().find((item) => item.id === selected()) ?? items()[0]
  const index = () => items().findIndex((item) => item.id === current()?.id)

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
    setItems((old) => [...old, { id, name: "New step", kind: "transform", instruction: "" }])
    setSelected(id)
    setMessage("")
  }

  function remove() {
    const id = current()?.id
    setItems((old) => old.filter((item) => item.id !== id))
    setMessage("")
  }

  function reorder(direction: -1 | 1) {
    const id = current()?.id
    if (id) setItems((old) => moveStep(old, id, direction))
    setMessage("")
  }

  function validate(action: "save" | "preview") {
    const list = items()
    if (!list.length || list.some((item) => !item.name.trim() || !item.instruction.trim())) {
      setError(true)
      setMessage(list.length ? "Each step needs a name and instruction." : "Add at least one step before continuing.")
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
    <section data-sodium-block="workflow-editor" data-block-shell="" aria-label="Workflow editor">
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
            <Button variant="outline" size="sm" onClick={add}>
              Add step
            </Button>
          </div>
          <div data-block-list="" data-block-step-list="">
            {items().map((item, idx) => (
              <Button
                key={item.id}
                variant="ghost"
                aria-label={"Edit " + item.name}
                data-current={current()?.id === item.id ? "" : undefined}
                onClick={() => setSelected(item.id)}
              >
                <span data-block-inline="">
                  <span data-block-step-number="">{idx + 1}</span>
                  <strong>{item.name || "Untitled step"}</strong>
                </span>
                <span data-block-mono="" data-block-xs="">
                  {item.kind}
                </span>
              </Button>
            ))}
          </div>
        </div>

        <div data-block-pane="">
          {current() ? (
            <div data-block-inspector="">
              <div data-block-row="">
                <h3>Step settings</h3>
                <div data-block-actions="">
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
                  <Button size="sm" variant="ghost" onClick={remove}>
                    Remove step
                  </Button>
                </div>
              </div>

              <div data-block-field-grid="">
                <div data-block-field="">
                  <label>Step name</label>
                  <Input aria-label="Step name" value={current()!.name} onValueChange={(name) => edit({ name })} />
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
                <label>Instruction</label>
                <Textarea
                  aria-label="Step instruction"
                  value={current()!.instruction}
                  onValueChange={(instruction) => edit({ instruction })}
                  rows={4}
                />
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
