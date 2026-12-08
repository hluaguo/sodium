"use client"
import { useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react"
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

function useControlled<T>(value: T | undefined, initial: () => T, onChange: ((value: T) => void) | undefined) {
  const [inner, setInner] = useState<T>(initial)
  const get = value === undefined ? inner : value
  const set = (next: T) => {
    if (value === undefined) setInner(() => next)
    onChange?.(next)
  }
  return [get, set] as const
}

const checkIcon = (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="m3.5 8.5 3 3 6-6.5" />
  </svg>
)

const skipIcon = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
    <path d="M4.5 8h7" />
  </svg>
)

/**
 * Multi-step onboarding checklist with live progress, resumable editable steps,
 * preserved per-step drafts, and an explicit completion handoff.
 */
export function SetupChecklist(props: SetupChecklistProps) {
  const id = useId()
  const [stepState, setStepState] = useState<Record<string, SetupStepState>>(() => setupInitialState(props.steps))
  const [drafts, setDrafts] = useState<Record<string, SetupValues>>(() => setupInitialDrafts(props.steps))
  const [errors, setErrors] = useState<Record<string, Record<string, string>>>({})
  const [direction, setDirection] = useState<"forward" | "backward">("forward")
  const [announcement, setAnnouncement] = useState("")
  const [railY, setRailY] = useState<number | null>(null)
  const listEl = useRef<HTMLOListElement>(null)

  const [activeId, setActiveId] = useControlled<string>(
    props.activeStepId,
    () => setupDefaultActiveId(props.steps, props.defaultActiveStepId),
    props.onActiveStepChange,
  )
  const [completed, setCompleted] = useControlled<boolean>(
    props.completed,
    () => props.defaultCompleted ?? false,
    undefined,
  )

  const progress = useMemo(() => setupProgress(props.steps, stepState), [props.steps, stepState])
  const activeIndex = useMemo(() => {
    const idx = props.steps.findIndex((step) => step.id === activeId)
    return idx >= 0 ? idx : 0
  }, [props.steps, activeId])
  const activeStep = props.steps[activeIndex]

  const selectStep = (nextId: string) => {
    const nextIdx = props.steps.findIndex((step) => step.id === nextId)
    if (nextIdx < 0) return
    setDirection(nextIdx < activeIndex ? "backward" : "forward")
    setActiveId(nextId)
    if (completed) setCompleted(false)
  }

  useLayoutEffect(() => {
    if (completed) return
    const measure = () => {
      const offset = setupRailOffset(listEl.current, activeId)
      if (offset !== null) setRailY(offset)
    }
    measure()
    const el = listEl.current
    if (!el || typeof ResizeObserver === "undefined") return
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [activeId, stepState, completed, props.steps.length])

  const getDraft = (step: SetupStep): SetupValues => drafts[step.id] ?? stepState[step.id]?.values ?? {}
  const getSaved = (step: SetupStep): SetupStepState => stepState[step.id] ?? { status: "pending", values: {} }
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
      ...stepState,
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
      ...stepState,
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
      ...stepState,
      [step.id]: { status: "pending", values: { ...saved.values } },
    }
    setStepState(nextState)
    props.onStepReopen?.(step.id, nextState)
    setAnnouncement(`Reopened ${step.title}.`)
  }

  const finishSetup = () => {
    if (!progress.readyToComplete) return
    const payload = setupCompletionPayload(props.steps, stepState)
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
    const value = getDraft(step)[field.id]
    const error = errors[step.id]?.[field.id]
    return (
      <div key={field.id} data-sd-setup-field="" data-kind={field.kind}>
        {field.kind === "text" ? (
          <>
            <label data-sd-setup-label="" htmlFor={fieldId}>
              {field.label}
            </label>
            <Input
              id={fieldId}
              aria-label={field.label}
              aria-invalid={error ? "true" : undefined}
              placeholder={field.placeholder}
              value={String(value ?? "")}
              onValueChange={(next) => updateField(step.id, field.id, next)}
            />
          </>
        ) : field.kind === "select" ? (
          <>
            <label data-sd-setup-label="" htmlFor={fieldId}>
              {field.label}
            </label>
            <div data-sd-setup-select="">
              <Select
                items={field.options ?? []}
                value={String(value ?? "")}
                onValueChange={(next) => {
                  if (next) updateField(step.id, field.id, next)
                }}
              >
                <SelectTrigger id={fieldId} aria-label={field.label} />
                <SelectContent>
                  {(field.options ?? []).map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </>
        ) : field.kind === "toggle" ? (
          <label data-sd-setup-toggle-row="">
            <span>{field.label}</span>
            <ToggleSwitch
              size="sm"
              aria-label={field.label}
              checked={value === true}
              onCheckedChange={(checked) => updateField(step.id, field.id, checked)}
            />
          </label>
        ) : (
          <>
            <span data-sd-setup-label="" id={`${fieldId}-label`}>
              {field.label}
            </span>
            <div data-sd-setup-choices="">
              <RadioGroup
                aria-labelledby={`${fieldId}-label`}
                value={String(value ?? "")}
                onValueChange={(next) => {
                  if (next) updateField(step.id, field.id, next)
                }}
              >
                {(field.options ?? []).map((option) => (
                  <label
                    key={option.value}
                    data-sd-setup-choice=""
                    data-selected={value === option.value ? "" : undefined}
                  >
                    <Radio value={option.value} />
                    <span data-sd-setup-choice-copy="">
                      <strong>{option.label}</strong>
                      {option.description ? <span>{option.description}</span> : null}
                    </span>
                  </label>
                ))}
              </RadioGroup>
            </div>
          </>
        )}
        {error ? (
          <p data-sd-setup-error="" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    )
  }

  return (
    <section
      data-slot="setup-checklist"
      data-sodium-block=""
      data-state={completed ? "complete" : "active"}
      aria-labelledby={`${id}-title`}
    >
      <header data-slot="setup-checklist-header">
        <div data-slot="setup-checklist-heading">
          <h2 id={`${id}-title`} data-slot="setup-checklist-title">
            {props.title ?? "Workspace setup"}
          </h2>
          <div data-slot="setup-checklist-progress">
            <AnimatedNumber value={progress.completedCount} label="Completed steps" />
            <span>of {progress.total} complete</span>
          </div>
        </div>
        <div data-sd-setup-header-actions="">
          {completed ? (
            <Button size="sm" variant="outline" onClick={() => setCompleted(false)}>
              Edit steps
            </Button>
          ) : (
            <Button
              size="sm"
              variant={progress.readyToComplete ? "primary" : "outline"}
              focusableWhenDisabled
              disabled={!progress.readyToComplete}
              onClick={() => finishSetup()}
            >
              {props.completeLabel ?? "Finish setup"}
            </Button>
          )}
        </div>
        <div
          data-sd-setup-track=""
          role="progressbar"
          aria-label="Setup progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress.ratio * 100)}
        >
          <span style={{ transform: `scaleX(${completed ? 1 : progress.ratio})` }} />
        </div>
      </header>

      {completed ? (
        <div data-slot="setup-checklist-complete">
          <div data-sd-setup-complete-head="">
            <span data-sd-setup-complete-icon="">{checkIcon}</span>
            <div>
              <h3 data-sd-setup-stage-title="">Setup complete</h3>
              <p data-sd-setup-stage-summary="">
                {progress.completedCount} of {progress.total} steps configured. Reopen any step whenever settings
                change.
              </p>
            </div>
          </div>
          <dl data-sd-setup-receipt-list="">
            {props.steps.map((step) => (
              <div key={step.id} data-sd-setup-receipt-row="">
                <dt>{step.title}</dt>
                <dd>{setupStepSummary(step, getSaved(step)) || "Not configured"}</dd>
              </div>
            ))}
          </dl>
          <div data-sd-setup-complete-actions="">
            <Button size="sm" variant="outline" onClick={() => setCompleted(false)}>
              Review steps
            </Button>
          </div>
        </div>
      ) : (
        <div data-slot="setup-checklist-body">
          <nav data-slot="setup-checklist-nav" aria-label="Setup steps">
            <ol ref={listEl} data-sd-setup-list="">
              <span
                data-sd-setup-rail-indicator=""
                data-ready={railY !== null ? "" : undefined}
                style={{ "--sd-rail-y": `${railY ?? 0}px` } as CSSProperties}
                aria-hidden="true"
              />
              {props.steps.map((step, index) => {
                const entry = getSaved(step)
                const isActive = activeStep?.id === step.id
                const dirty = isStepDirty(step)
                const summary = setupStepSummary(step, entry)
                return (
                  <li
                    key={step.id}
                    data-sd-setup-step=""
                    data-step-id={step.id}
                    data-status={entry.status}
                    data-active={isActive ? "" : undefined}
                  >
                    <Button
                      variant="ghost"
                      data-sd-setup-step-btn=""
                      aria-current={isActive ? "step" : undefined}
                      aria-label={`Step ${index + 1}: ${step.title} (${entry.status})`}
                      onClick={() => selectStep(step.id)}
                    >
                      <span data-sd-setup-glyph="" aria-hidden="true">
                        {entry.status === "completed"
                          ? checkIcon
                          : entry.status === "skipped"
                            ? skipIcon
                            : String(index + 1).padStart(2, "0")}
                      </span>
                      <span data-sd-setup-step-copy="">
                        <span data-sd-setup-step-name="">
                          <span>{step.title}</span>
                          {dirty ? <span data-sd-setup-dirty-dot="" aria-hidden="true" /> : null}
                        </span>
                        {summary ? <span data-sd-setup-step-meta="">{summary}</span> : null}
                      </span>
                    </Button>
                  </li>
                )
              })}
            </ol>
          </nav>

          <div data-slot="setup-checklist-stage">
            {activeStep
              ? (() => {
                  const step = activeStep
                  const entry = getSaved(step)
                  const dirty = isStepDirty(step)
                  const stepNumber = activeIndex + 1
                  const prevStep = props.steps[activeIndex - 1]
                  const nextStep = props.steps[activeIndex + 1]
                  const isCompleted = entry.status === "completed"
                  return (
                    <form
                      key={step.id}
                      data-sd-setup-panel=""
                      data-direction={direction}
                      onSubmit={(event) => {
                        event.preventDefault()
                        void saveStep(step)
                      }}
                    >
                      <div data-sd-setup-stage-head="">
                        <span data-sd-setup-kicker="">
                          <span>
                            Step {stepNumber} of {props.steps.length}
                          </span>
                          {step.optional ? <span>Optional</span> : null}
                        </span>
                        <h3 data-sd-setup-stage-title="">{step.title}</h3>
                        {step.summary ? <p data-sd-setup-stage-summary="">{step.summary}</p> : null}
                      </div>

                      <div data-slot="setup-checklist-fields">
                        {step.fields.map((field) => renderField(step, field))}
                      </div>

                      <div data-slot="setup-checklist-footer">
                        <div data-sd-setup-footer-group="">
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            focusableWhenDisabled
                            disabled={!prevStep}
                            onClick={() => {
                              if (prevStep) selectStep(prevStep.id)
                            }}
                          >
                            Previous
                          </Button>
                          {step.optional && entry.status === "pending" ? (
                            <Button type="button" size="sm" variant="ghost" onClick={() => skipStep(step)}>
                              Skip step
                            </Button>
                          ) : null}
                          {entry.status !== "pending" && !dirty ? (
                            <Button type="button" size="sm" variant="ghost" onClick={() => reopenStep(step)}>
                              Reopen step
                            </Button>
                          ) : null}
                        </div>

                        <div data-sd-setup-footer-group="">
                          {dirty ? (
                            <Button type="button" size="sm" variant="ghost" onClick={() => resetStepDraft(step)}>
                              Reset
                            </Button>
                          ) : null}
                          {!isCompleted || dirty ? (
                            <Button
                              type="submit"
                              size="sm"
                              variant="primary"
                              onClick={(event) => {
                                event.preventDefault()
                                return saveStep(step)
                              }}
                            >
                              {isCompleted ? "Update step" : nextStep ? "Save and continue" : "Save step"}
                            </Button>
                          ) : nextStep ? (
                            <Button type="button" size="sm" variant="outline" onClick={() => selectStep(nextStep.id)}>
                              Next step
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    </form>
                  )
                })()
              : null}
          </div>
        </div>
      )}

      <span data-sd-setup-sr="" role="status" aria-live="polite">
        {announcement}
      </span>
    </section>
  )
}
