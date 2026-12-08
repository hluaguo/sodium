import { For, Show } from "solid-js"
import type { ChangeDetails } from "@ui-sdk/core"
import { createParts } from "@ui-sdk/solid/primitive"
import { Button } from "./button"
import { StatusGlyph } from "./status-glyph"
import { planPrimitive, type PlanChangeReason, type PlanStep, type PlanStepStatus } from "@/lib/sodium-plan"
import "./plan.css"

export type { PlanStep, PlanStepStatus }

const { Root, Step, MoveUp, MoveDown, Remove, Restore } = createParts(planPrimitive, {
  root: "div",
  step: "li",
  moveUp: "button",
  moveDown: "button",
  remove: "button",
  restore: "button",
})

const Icon = (props: { d: string }) => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d={props.d} />
  </svg>
)

export type PlanProps = {
  steps: PlanStep[]
  /** Accessible name. Defaults to "Plan". */
  label?: string
  /** Review mode: steps can be reordered and removed before running. */
  editable?: boolean
  /** Ordered ids of the steps that will run. */
  value?: string[]
  defaultValue?: string[]
  onValueChange?: (value: string[], details: ChangeDetails<PlanChangeReason>) => void
  /** Shows a Run button while editable; receives the final order. */
  onRun?: (ids: string[]) => void
  runLabel?: string
}

/**
 * An agent's plan, reviewed before it runs and tracked while it does. The
 * same list becomes the run's ledger: a rail fills step by step as work completes.
 */
export function Plan(props: PlanProps) {
  return (
    <Root
      steps={props.steps}
      value={props.value}
      defaultValue={props.defaultValue}
      editable={props.editable}
      onValueChange={props.onValueChange}
      role="group"
      aria-label={props.label ?? "Plan"}
    >
      {(state) => {
        const ordered = () =>
          state.value.map((id) => props.steps.find((step) => step.id === id)).filter((step): step is PlanStep => !!step)
        const complete = () => ordered().filter((step) => step.status === "complete").length
        return (
          <>
            <ol data-sd-plan-steps="">
              <For each={ordered()}>
                {(step) => (
                  <Step value={step.id} data-status={step.status ?? "pending"}>
                    <span data-sd-plan-marker="">
                      <Show
                        when={state.editable}
                        fallback={
                          <StatusGlyph
                            status={
                              step.status === "complete"
                                ? "complete"
                                : step.status === "running"
                                  ? "running"
                                  : step.status === "error"
                                    ? "error"
                                    : step.status === "skipped"
                                      ? "skipped"
                                      : "pending"
                            }
                          />
                        }
                      >
                        <span data-sd-plan-number="" aria-hidden="true" />
                      </Show>
                    </span>
                    <span data-sd-plan-copy="">
                      <span data-sd-plan-title="">{step.title}</span>
                      <Show when={step.detail}>
                        <small>{step.detail}</small>
                      </Show>
                    </span>
                    <Show when={state.editable}>
                      <span data-sd-plan-controls="">
                        <MoveUp value={step.id} aria-label={`Move up: ${step.title}`}>
                          <Icon d="m4.5 9.5 3.5-3.5 3.5 3.5" />
                        </MoveUp>
                        <MoveDown value={step.id} aria-label={`Move down: ${step.title}`}>
                          <Icon d="m4.5 6.5 3.5 3.5 3.5-3.5" />
                        </MoveDown>
                        <Remove value={step.id} aria-label={`Remove: ${step.title}`}>
                          <Icon d="M5 5l6 6M11 5l-6 6" />
                        </Remove>
                      </span>
                    </Show>
                  </Step>
                )}
              </For>
            </ol>
            <div data-sd-plan-footer="">
              <Show
                when={state.editable}
                fallback={
                  <span>
                    {complete()} of {ordered().length} complete
                  </span>
                }
              >
                <span>
                  {ordered().length} {ordered().length === 1 ? "step" : "steps"}
                </span>
                <Restore>Restore {state.removed}</Restore>
                <Show when={props.onRun}>
                  <Button size="sm" disabled={!ordered().length} onClick={() => props.onRun?.(state.value)}>
                    {props.runLabel ?? "Run plan"}
                  </Button>
                </Show>
              </Show>
            </div>
          </>
        )
      }}
    </Root>
  )
}
