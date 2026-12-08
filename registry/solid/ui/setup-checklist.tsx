import { createEffect, createMemo, createSignal, createUniqueId, For, Match, Show, Switch } from "solid-js"
import { AnimatedNumber } from "./animated-number"
import { Button } from "./button"
import { Input } from "./input"
import { Radio, RadioGroup } from "./radio"
import { Select, SelectContent, SelectItem, SelectTrigger } from "./select"
import { Switch as ToggleSwitch } from "./switch"
import {
  setupCompletionPayload,
  setupDefaultActiveId,
  setupInitialDrafts,
  setupInitialState,
  setupNextStepId,
  setupProgress,
  setupRailOffset,
  setupStepSummary,
  setupValidateStep,
  setupValuesEqual,
  type SetupChecklistProps,
  type SetupField,
  type SetupStep,
  type SetupStepState,
  type SetupValues,
} from "@/lib/sodium-setup-checklist"
import "./setup-checklist.css"

export type {
  SetupChecklistCompletion,
  SetupChecklistProps,
  SetupField,
  SetupFieldKind,
  SetupFieldOption,
  SetupStep,
  SetupStepState,
  SetupStepStatus,
  SetupValues,
} from "@/lib/sodium-setup-checklist"

function controlled<T>(value: () => T | undefined, initial: () => T, onChange: () => ((value: T) => void) | undefined) {
  const [inner, setInner] = createSignal<T>(initial)
  const get = () => {
    const outer = value()
    return outer === undefined ? inner() : outer
  }
  const set = (next: T) => {
    if (value() === undefined) setInner(() => next)
    onChange()?.(next)
  }
  return [get, set] as const
}

const checkIcon = () => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="m3.5 8.5 3 3 6-6.5" />
  </svg>
)

const skipIcon = () => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linecap="round"
    aria-hidden="true"
  >
    <path d="M4.5 8h7" />
  </svg>
)

/**
 * Multi-step onboarding checklist with live progress, resumable editable steps,
 * preserved per-step drafts, and an explicit completion handoff.
 */
export function SetupChecklist(props: SetupChecklistProps) {
  const id = createUniqueId()
  const [stepState, setStepState] = createSignal<Record<string, SetupStepState>>(() => setupInitialState(props.steps))
  const [drafts, setDrafts] = createSignal<Record<string, SetupValues>>(() => setupInitialDrafts(props.steps))
  const [errors, setErrors] = createSignal<Record<string, Record<string, string>>>({})
  const [direction, setDirection] = createSignal<"forward" | "backward">("forward")
  const [announcement, setAnnouncement] = createSignal("")
  const [railY, setRailY] = createSignal<number | null>(null)
  let listEl: HTMLOListElement | undefined

  const [activeId, setActiveId] = controlled<string>(
    () => props.activeStepId,
    () => setupDefaultActiveId(props.steps, props.defaultActiveStepId),
    () => props.onActiveStepChange,
  )
  const [completed, setCompleted] = controlled<boolean>(
    () => props.completed,
    () => props.defaultCompleted ?? false,
    () => undefined,
  )

  const progress = createMemo(() => setupProgress(props.steps, stepState()))
  const activeIndex = createMemo(() => {
    const idx = props.steps.findIndex((step) => step.id === activeId())
    return idx >= 0 ? idx : 0
  })
  const activeStep = createMemo<SetupStep | undefined>(() => props.steps[activeIndex()])

  const selectStep = (nextId: string) => {
    const currentIdx = activeIndex()
    const nextIdx = props.steps.findIndex((step) => step.id === nextId)
    if (nextIdx < 0) return
    setDirection(nextIdx < currentIdx ? "backward" : "forward")
    setActiveId(nextId)
    if (completed()) setCompleted(false)
  }

  createEffect(
    () => [activeId(), stepState(), completed(), props.steps.length] as const,
    ([id, _steps, complete]) => {
      if (complete) return
      const measure = () => {
        const offset = setupRailOffset(listEl, id)
        if (offset !== null) setRailY(offset)
      }
      measure()
      const el = listEl
      if (!el || typeof ResizeObserver === "undefined") return
      const ro = new ResizeObserver(measure)
      ro.observe(el)
      return () => ro.disconnect()
    },
  )

  const getDraft = (step: SetupStep): SetupValues => drafts()[step.id] ?? stepState()[step.id]?.values ?? {}
  const getSaved = (step: SetupStep): SetupStepState => stepState()[step.id] ?? { status: "pending", values: {} }
  const isStepDirty = (step: SetupStep): boolean =>
    !setupValuesEqual(getDraft(step), getSaved(step).values, step.fields)

  const updateField = (stepId: string, fieldId: string, value: string | boolean) => {
    setDrafts((prev) => ({
      ...prev,
      [stepId]: { ...prev[stepId], [fieldId]: value },
    }))
    setErrors((prev) => {
      if (!prev[stepId]?.[fieldId]) return prev
      const nextStepErrors = { ...prev[stepId] }
      delete nextStepErrors[fieldId]
      return { ...prev, [stepId]: nextStepErrors }
    })
  }

  const resetStepDraft = (step: SetupStep) => {
    const saved = getSaved(step)
    setDrafts((prev) => ({ ...prev, [step.id]: { ...saved.values } }))
    setErrors((prev) => ({ ...prev, [step.id]: {} }))
    setAnnouncement(`Reset changes on ${step.title}.`)
  }

  const saveStep = (step: SetupStep) => {
    const currentValues = { ...getDraft(step) }
    const stepErrors = setupValidateStep(step, currentValues)
    if (Object.keys(stepErrors).length > 0) {
      setErrors((prev) => ({ ...prev, [step.id]: stepErrors }))
      setAnnouncement(`Fix required fields in ${step.title}.`)
      return
    }
    const wasCompleted = getSaved(step).status === "completed"
    const nextState: Record<string, SetupStepState> = {
      ...stepState(),
      [step.id]: { status: "completed", values: currentValues },
    }
    const result = props.onStepSave?.(step.id, currentValues, nextState)
    const commit = () => {
      setStepState(nextState)
      setErrors((prev) => ({ ...prev, [step.id]: {} }))
      setAnnouncement(wasCompleted ? `Updated ${step.title}.` : `Saved ${step.title}.`)
      if (!wasCompleted) {
        const nextId = setupNextStepId(props.steps, nextState, step.id)
        if (nextId) selectStep(nextId)
      }
    }
    if (result && typeof (result as PromiseLike<unknown>).then === "function") {
      return Promise.resolve(result).then(() => {
        commit()
      })
    }
    commit()
    return undefined
  }

  const skipStep = (step: SetupStep) => {
    if (!step.optional) return
    const saved = getSaved(step)
    const nextState: Record<string, SetupStepState> = {
      ...stepState(),
      [step.id]: { status: "skipped", values: { ...saved.values } },
    }
    setStepState(nextState)
    setErrors((prev) => ({ ...prev, [step.id]: {} }))
    props.onStepSkip?.(step.id, nextState)
    setAnnouncement(`Skipped ${step.title}.`)
    const nextId = setupNextStepId(props.steps, nextState, step.id)
    if (nextId) selectStep(nextId)
  }

  const reopenStep = (step: SetupStep) => {
    const saved = getSaved(step)
    const nextState: Record<string, SetupStepState> = {
      ...stepState(),
      [step.id]: { status: "pending", values: { ...saved.values } },
    }
    setStepState(nextState)
    props.onStepReopen?.(step.id, nextState)
    setAnnouncement(`Reopened ${step.title}.`)
  }

  const finishSetup = () => {
    if (!progress().readyToComplete) return
    const payload = setupCompletionPayload(props.steps, stepState())
    const result = props.onComplete?.(payload)
    const done = () => {
      setCompleted(true)
      setAnnouncement("Workspace setup complete.")
    }
    if (result && typeof (result as PromiseLike<unknown>).then === "function") {
      return Promise.resolve(result).then(() => {
        done()
      })
    }
    done()
    return undefined
  }

  const renderField = (step: SetupStep, field: SetupField) => {
    const fieldId = `${id}-${step.id}-${field.id}`
    const value = () => getDraft(step)[field.id]
    const error = () => errors()[step.id]?.[field.id]
    return (
      <div data-sd-setup-field="" data-kind={field.kind}>
        <Switch>
          <Match when={field.kind === "text"}>
            <label data-sd-setup-label="" for={fieldId}>
              {field.label}
            </label>
            <Input
              id={fieldId}
              aria-label={field.label}
              aria-invalid={error() ? "true" : undefined}
              placeholder={field.placeholder}
              value={String(value() ?? "")}
              onValueChange={(next) => updateField(step.id, field.id, next)}
            />
          </Match>
          <Match when={field.kind === "select"}>
            <label data-sd-setup-label="" for={fieldId}>
              {field.label}
            </label>
            <div data-sd-setup-select="">
              <Select
                items={field.options ?? []}
                value={String(value() ?? "")}
                onValueChange={(next) => {
                  if (next) updateField(step.id, field.id, next)
                }}
              >
                <SelectTrigger id={fieldId} aria-label={field.label} />
                <SelectContent>
                  <For each={field.options ?? []}>
                    {(option) => <SelectItem value={option.value}>{option.label}</SelectItem>}
                  </For>
                </SelectContent>
              </Select>
            </div>
          </Match>
          <Match when={field.kind === "toggle"}>
            <label data-sd-setup-toggle-row="">
              <span>{field.label}</span>
              <ToggleSwitch
                size="sm"
                aria-label={field.label}
                checked={value() === true}
                onCheckedChange={(checked) => updateField(step.id, field.id, checked)}
              />
            </label>
          </Match>
          <Match when={field.kind === "choice"}>
            <span data-sd-setup-label="" id={`${fieldId}-label`}>
              {field.label}
            </span>
            <div data-sd-setup-choices="">
              <RadioGroup
                aria-labelledby={`${fieldId}-label`}
                value={String(value() ?? "")}
                onValueChange={(next) => {
                  if (next) updateField(step.id, field.id, next)
                }}
              >
                <For each={field.options ?? []}>
                  {(option) => (
                    <label data-sd-setup-choice="" data-selected={value() === option.value ? "" : undefined}>
                      <Radio value={option.value} />
                      <span data-sd-setup-choice-copy="">
                        <strong>{option.label}</strong>
                        <Show when={option.description}>
                          <span>{option.description}</span>
                        </Show>
                      </span>
                    </label>
                  )}
                </For>
              </RadioGroup>
            </div>
          </Match>
        </Switch>
        <Show when={error()}>
          <p data-sd-setup-error="" role="alert">
            {error()}
          </p>
        </Show>
      </div>
    )
  }

  return (
    <section
      data-slot="setup-checklist"
      data-sodium-block=""
      data-state={completed() ? "complete" : "active"}
      aria-labelledby={`${id}-title`}
    >
      <header data-slot="setup-checklist-header">
        <div data-slot="setup-checklist-heading">
          <h2 id={`${id}-title`} data-slot="setup-checklist-title">
            {props.title ?? "Workspace setup"}
          </h2>
          <div data-slot="setup-checklist-progress">
            <AnimatedNumber value={progress().completedCount} label="Completed steps" />
            <span>of {progress().total} complete</span>
          </div>
        </div>
        <div data-sd-setup-header-actions="">
          <Show
            when={completed()}
            fallback={
              <Button
                size="sm"
                variant={progress().readyToComplete ? "primary" : "outline"}
                focusableWhenDisabled
                disabled={!progress().readyToComplete}
                onClick={() => finishSetup()}
              >
                {props.completeLabel ?? "Finish setup"}
              </Button>
            }
          >
            <Button size="sm" variant="outline" onClick={() => setCompleted(false)}>
              Edit steps
            </Button>
          </Show>
        </div>
        <div
          data-sd-setup-track=""
          role="progressbar"
          aria-label="Setup progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress().ratio * 100)}
        >
          <span style={{ transform: `scaleX(${completed() ? 1 : progress().ratio})` }} />
        </div>
      </header>

      <Show
        when={!completed()}
        fallback={
          <div data-slot="setup-checklist-complete">
            <div data-sd-setup-complete-head="">
              <span data-sd-setup-complete-icon="">{checkIcon()}</span>
              <div>
                <h3 data-sd-setup-stage-title="">Setup complete</h3>
                <p data-sd-setup-stage-summary="">
                  {progress().completedCount} of {progress().total} steps configured. Reopen any step whenever settings
                  change.
                </p>
              </div>
            </div>
            <dl data-sd-setup-receipt-list="">
              <For each={props.steps}>
                {(step) => (
                  <div data-sd-setup-receipt-row="">
                    <dt>{step.title}</dt>
                    <dd>{setupStepSummary(step, getSaved(step)) || "Not configured"}</dd>
                  </div>
                )}
              </For>
            </dl>
            <div data-sd-setup-complete-actions="">
              <Button size="sm" variant="outline" onClick={() => setCompleted(false)}>
                Review steps
              </Button>
            </div>
          </div>
        }
      >
        <div data-slot="setup-checklist-body">
          <nav data-slot="setup-checklist-nav" aria-label="Setup steps">
            <ol ref={listEl} data-sd-setup-list="">
              <span
                data-sd-setup-rail-indicator=""
                data-ready={railY() !== null ? "" : undefined}
                style={{ "--sd-rail-y": `${railY() ?? 0}px` }}
                aria-hidden="true"
              />
              <For each={props.steps}>
                {(step, index) => {
                  const entry = () => getSaved(step)
                  const isActive = () => activeStep()?.id === step.id
                  const dirty = () => isStepDirty(step)
                  const summary = () => setupStepSummary(step, entry())
                  return (
                    <li
                      data-sd-setup-step=""
                      data-step-id={step.id}
                      data-status={entry().status}
                      data-active={isActive() ? "" : undefined}
                    >
                      <Button
                        variant="ghost"
                        data-sd-setup-step-btn=""
                        aria-current={isActive() ? "step" : undefined}
                        aria-label={`Step ${index() + 1}: ${step.title} (${entry().status})`}
                        onClick={() => selectStep(step.id)}
                      >
                        <span data-sd-setup-glyph="" aria-hidden="true">
                          <Switch fallback={String(index() + 1).padStart(2, "0")}>
                            <Match when={entry().status === "completed"}>{checkIcon()}</Match>
                            <Match when={entry().status === "skipped"}>{skipIcon()}</Match>
                          </Switch>
                        </span>
                        <span data-sd-setup-step-copy="">
                          <span data-sd-setup-step-name="">
                            <span>{step.title}</span>
                            <Show when={dirty()}>
                              <span data-sd-setup-dirty-dot="" aria-hidden="true" />
                            </Show>
                          </span>
                          <Show when={summary()}>
                            <span data-sd-setup-step-meta="">{summary()}</span>
                          </Show>
                        </span>
                      </Button>
                    </li>
                  )
                }}
              </For>
            </ol>
          </nav>

          <div data-slot="setup-checklist-stage">
            <Show when={activeStep()} keyed>
              {(step) => {
                const entry = () => getSaved(step)
                const dirty = () => isStepDirty(step)
                const stepNumber = () => props.steps.findIndex((item) => item.id === step.id) + 1
                const prevStep = () => props.steps[stepNumber() - 2]
                const nextStep = () => props.steps[stepNumber()]
                const isCompleted = () => entry().status === "completed"
                return (
                  <form
                    data-sd-setup-panel=""
                    data-direction={direction()}
                    onSubmit={(event) => {
                      event.preventDefault()
                      void saveStep(step)
                    }}
                  >
                    <div data-sd-setup-stage-head="">
                      <span data-sd-setup-kicker="">
                        <span>
                          Step {stepNumber()} of {props.steps.length}
                        </span>
                        <Show when={step.optional}>
                          <span>Optional</span>
                        </Show>
                      </span>
                      <h3 data-sd-setup-stage-title="">{step.title}</h3>
                      <Show when={step.summary}>
                        <p data-sd-setup-stage-summary="">{step.summary}</p>
                      </Show>
                    </div>

                    <div data-slot="setup-checklist-fields">
                      <For each={step.fields}>{(field) => renderField(step, field)}</For>
                    </div>

                    <div data-slot="setup-checklist-footer">
                      <div data-sd-setup-footer-group="">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          focusableWhenDisabled
                          disabled={!prevStep()}
                          onClick={() => {
                            const prev = prevStep()
                            if (prev) selectStep(prev.id)
                          }}
                        >
                          Previous
                        </Button>
                        <Show when={step.optional && entry().status === "pending"}>
                          <Button type="button" size="sm" variant="ghost" onClick={() => skipStep(step)}>
                            Skip step
                          </Button>
                        </Show>
                        <Show when={entry().status !== "pending" && !dirty()}>
                          <Button type="button" size="sm" variant="ghost" onClick={() => reopenStep(step)}>
                            Reopen step
                          </Button>
                        </Show>
                      </div>

                      <div data-sd-setup-footer-group="">
                        <Show when={dirty()}>
                          <Button type="button" size="sm" variant="ghost" onClick={() => resetStepDraft(step)}>
                            Reset
                          </Button>
                        </Show>
                        <Show
                          when={!isCompleted() || dirty()}
                          fallback={
                            <Show when={nextStep()}>
                              {(target) => (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => selectStep(target().id)}
                                >
                                  Next step
                                </Button>
                              )}
                            </Show>
                          }
                        >
                          <Button
                            type="submit"
                            size="sm"
                            variant="primary"
                            onClick={(event) => {
                              event.preventDefault()
                              return saveStep(step)
                            }}
                          >
                            {isCompleted() ? "Update step" : nextStep() ? "Save and continue" : "Save step"}
                          </Button>
                        </Show>
                      </div>
                    </div>
                  </form>
                )
              }}
            </Show>
          </div>
        </div>
      </Show>

      <span data-sd-setup-sr="" role="status" aria-live="polite">
        {announcement()}
      </span>
    </section>
  )
}
