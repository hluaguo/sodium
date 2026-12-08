"use client"
import { useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react"
import {
  lastReachableStep,
  nextStepId,
  prevStepId,
  stepDirection,
  stepKeyIndex,
  stepProgressRatio,
  stepStatus,
  type StepperOptions,
  type StepperStep as Step,
} from "@/lib/sodium-stepper"
import { Button } from "./button"
import "./stepper.css"

export type { StepperOrientation } from "@/lib/sodium-stepper"
export type StepperStep = Step<ReactNode>
export type StepperProps = StepperOptions<ReactNode>

export function Stepper(props: StepperProps) {
  const { steps, label = "Setup progress", orientation = "horizontal" } = props
  const [value, setValue] = useState(() => props.defaultValue ?? steps[0]?.id)
  const [localCompleted, setCompleted] = useState<readonly string[]>(props.defaultCompleted ?? [])
  const completed = props.completed ?? localCompleted
  const index = Math.max(
    0,
    steps.findIndex((step) => step.id === (props.value ?? value)),
  )
  const active = steps[index]
  const [motion, setMotion] = useState({ id: active?.id, direction: 0 })
  if (active?.id !== motion.id) {
    setMotion({
      id: active?.id,
      direction: stepDirection(
        steps.findIndex((step) => step.id === motion.id),
        index,
      ),
    })
  }
  const last = lastReachableStep(steps, completed, !!props.linear, index)
  const list = useRef<HTMLOListElement>(null)
  const prefix = useId()
  if (!active) return null

  function select(id: string | undefined) {
    if (id === undefined || id === active.id) return
    if (props.value === undefined) setValue(id)
    props.onValueChange?.(id)
  }

  function advance() {
    if (!completed.includes(active.id)) {
      const updated = [...completed, active.id]
      if (props.completed === undefined) setCompleted(updated)
      props.onCompletedChange?.(updated)
    }
    const next = nextStepId(steps, active.id)
    if (next === undefined) props.onComplete?.()
    else select(next)
  }

  function navigate(event: KeyboardEvent, position: number) {
    const next = stepKeyIndex(event.key, position, last)
    if (next === undefined) return
    event.preventDefault()
    list.current?.querySelectorAll<HTMLButtonElement>("[data-sd-step-trigger]")[next]?.focus()
    select(steps[next]?.id)
  }

  const final = index === steps.length - 1
  return (
    <div data-slot="stepper" data-orientation={orientation}>
      <nav aria-label={label}>
        <ol
          ref={list}
          data-slot="stepper-list"
          style={
            {
              "--sd-step-count": steps.length,
              "--sd-step-progress": stepProgressRatio(index, steps.length),
            } as CSSProperties
          }
        >
          {steps.map((step, i) => (
            <li key={step.id} data-status={stepStatus(step.id, active.id, completed)}>
              <Button
                variant="ghost"
                data-sd-step-trigger=""
                disabled={i > last}
                aria-label={`Step ${i + 1}: ${step.title}${completed.includes(step.id) ? ", completed" : ""}`}
                aria-current={i === index ? "step" : undefined}
                aria-controls={`${prefix}-panel-${i}`}
                tabIndex={i === index ? 0 : -1}
                onClick={() => select(step.id)}
                onKeyDown={(event) => navigate(event, i)}
              >
                <span data-slot="stepper-badge" aria-hidden="true">
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  <svg
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m3.5 8 3 3 6-6" />
                  </svg>
                </span>
                <span data-slot="stepper-label">{step.title}</span>
              </Button>
            </li>
          ))}
        </ol>
      </nav>
      <div data-slot="stepper-panels">
        {steps.map((step, i) => (
          <section
            key={step.id}
            id={`${prefix}-panel-${i}`}
            aria-labelledby={`${prefix}-title-${i}`}
            data-slot="stepper-panel"
            data-active={i === index ? "" : undefined}
            data-direction={i === index ? motion.direction : undefined}
            inert={i !== index}
            data-agent-hidden={i !== index ? "" : undefined}
          >
            <h2 data-slot="stepper-title" id={`${prefix}-title-${i}`}>
              {step.title}
            </h2>
            {step.summary && <p data-slot="stepper-summary">{step.summary}</p>}
            {step.content}
          </section>
        ))}
      </div>
      <div data-slot="stepper-footer">
        <Button
          variant="outline"
          disabled={index === 0}
          aria-label={`Back to ${steps[index - 1]?.title ?? "previous step"}`}
          onClick={() => select(prevStepId(steps, active.id))}
        >
          Back
        </Button>
        <Button aria-label={final ? `Complete ${label}` : `Continue to ${steps[index + 1].title}`} onClick={advance}>
          {final ? "Complete" : "Continue"}
        </Button>
      </div>
    </div>
  )
}
