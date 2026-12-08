import { createMemo, createSignal, createUniqueId, For, Show } from "solid-js"
import type { JSX } from "@solidjs/web"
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
export type StepperStep = Step<JSX.Element>
export type StepperProps = StepperOptions<JSX.Element>

export function Stepper(props: StepperProps) {
  const [value, setValue] = createSignal(() => props.defaultValue ?? props.steps[0]?.id)
  const [localCompleted, setCompleted] = createSignal<readonly string[]>(() => props.defaultCompleted ?? [])
  const completed = () => props.completed ?? localCompleted()
  const index = createMemo(() =>
    Math.max(
      0,
      props.steps.findIndex((step) => step.id === (props.value ?? value())),
    ),
  )
  const active = () => props.steps[index()]
  const motion = createMemo<{ id?: string; direction: number }>((previous) => {
    const id = active()?.id
    if (previous && previous.id === id) return previous
    return {
      id,
      direction: stepDirection(
        props.steps.findIndex((step) => step.id === previous?.id),
        index(),
      ),
    }
  })
  const last = () => lastReachableStep(props.steps, completed(), !!props.linear, index())
  const label = () => props.label ?? "Setup progress"
  const final = () => index() === props.steps.length - 1
  const prefix = createUniqueId()
  let list!: HTMLOListElement

  function select(id: string | undefined) {
    if (id === undefined || id === active().id) return
    if (props.value === undefined) setValue(id)
    props.onValueChange?.(id)
  }

  function advance() {
    const id = active().id
    if (!completed().includes(id)) {
      const updated = [...completed(), id]
      if (props.completed === undefined) setCompleted(updated)
      props.onCompletedChange?.(updated)
    }
    const next = nextStepId(props.steps, id)
    if (next === undefined) props.onComplete?.()
    else select(next)
  }

  function navigate(event: KeyboardEvent, position: number) {
    const next = stepKeyIndex(event.key, position, last())
    if (next === undefined) return
    event.preventDefault()
    list.querySelectorAll<HTMLButtonElement>("[data-sd-step-trigger]")[next]?.focus()
    select(props.steps[next]?.id)
  }

  return (
    <Show when={props.steps.length > 0}>
      <div data-slot="stepper" data-orientation={props.orientation ?? "horizontal"}>
        <nav aria-label={label()}>
          <ol
            ref={list}
            data-slot="stepper-list"
            style={{
              "--sd-step-count": props.steps.length,
              "--sd-step-progress": stepProgressRatio(index(), props.steps.length),
            }}
          >
            <For each={props.steps} keyed={(step) => step.id}>
              {(step, i) => (
                <li data-status={stepStatus(step().id, active().id, completed())}>
                  <Button
                    variant="ghost"
                    data-sd-step-trigger=""
                    disabled={i() > last()}
                    aria-label={`Step ${i() + 1}: ${step().title}${completed().includes(step().id) ? ", completed" : ""}`}
                    aria-current={i() === index() ? "step" : undefined}
                    aria-controls={`${prefix}-panel-${i()}`}
                    tabindex={i() === index() ? 0 : -1}
                    onClick={() => select(step().id)}
                    onKeyDown={(event) => navigate(event, i())}
                  >
                    <span data-slot="stepper-badge" aria-hidden="true">
                      <span>{String(i() + 1).padStart(2, "0")}</span>
                      <svg
                        viewBox="0 0 16 16"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.5"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      >
                        <path d="m3.5 8 3 3 6-6" />
                      </svg>
                    </span>
                    <span data-slot="stepper-label">{step().title}</span>
                  </Button>
                </li>
              )}
            </For>
          </ol>
        </nav>
        <div data-slot="stepper-panels">
          <For each={props.steps} keyed={(step) => step.id}>
            {(step, i) => (
              <section
                id={`${prefix}-panel-${i()}`}
                aria-labelledby={`${prefix}-title-${i()}`}
                data-slot="stepper-panel"
                data-active={i() === index() ? "" : undefined}
                data-direction={i() === index() ? motion().direction : undefined}
                inert={i() !== index()}
                data-agent-hidden={i() !== index() ? "" : undefined}
              >
                <h2 data-slot="stepper-title" id={`${prefix}-title-${i()}`}>
                  {step().title}
                </h2>
                <Show when={step().summary}>
                  <p data-slot="stepper-summary">{step().summary}</p>
                </Show>
                {step().content}
              </section>
            )}
          </For>
        </div>
        <div data-slot="stepper-footer">
          <Button
            variant="outline"
            disabled={index() === 0}
            aria-label={`Back to ${props.steps[index() - 1]?.title ?? "previous step"}`}
            onClick={() => select(prevStepId(props.steps, active().id))}
          >
            Back
          </Button>
          <Button
            aria-label={final() ? `Complete ${label()}` : `Continue to ${props.steps[index() + 1].title}`}
            onClick={advance}
          >
            {final() ? "Complete" : "Continue"}
          </Button>
        </div>
      </div>
    </Show>
  )
}
