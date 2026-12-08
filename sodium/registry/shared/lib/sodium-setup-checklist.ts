/**
 * Framework-independent state, validation, summary, and indicator math
 * for Sodium's SetupChecklist block.
 */

export type SetupFieldOption = {
  value: string
  label: string
  description?: string
}

export type SetupFieldKind = "text" | "select" | "toggle" | "choice"

export type SetupField = {
  id: string
  label: string
  kind: SetupFieldKind
  placeholder?: string
  required?: boolean
  options?: SetupFieldOption[]
  defaultValue?: string | boolean
}

export type SetupStepStatus = "pending" | "completed" | "skipped"

export type SetupValues = Record<string, string | boolean>

export type SetupStep = {
  id: string
  title: string
  summary?: string
  optional?: boolean
  status?: SetupStepStatus
  fields: SetupField[]
  values?: SetupValues
}

export type SetupStepState = {
  status: SetupStepStatus
  values: SetupValues
}

export type SetupChecklistCompletion = {
  completedIds: string[]
  skippedIds: string[]
  valuesByStep: Record<string, SetupValues>
}

export type SetupChecklistProps = {
  /** Heading and accessible name. Defaults to `"Workspace setup"`. */
  title?: string
  /** Ordered onboarding steps with editable fields and initial values. */
  steps: SetupStep[]
  /** Controlled active step id. */
  activeStepId?: string
  /** Initial active step id when uncontrolled. Defaults to the first pending step. */
  defaultActiveStepId?: string
  onActiveStepChange?: (stepId: string) => void
  /** Controlled completion state. */
  completed?: boolean
  /** Initial completion state when uncontrolled. */
  defaultCompleted?: boolean
  /** Called when a step is saved or updated. Return a Promise for pending button feedback. */
  onStepSave?: (stepId: string, values: SetupValues, state: Record<string, SetupStepState>) => unknown
  /** Called when an optional step is skipped. */
  onStepSkip?: (stepId: string, state: Record<string, SetupStepState>) => void
  /** Called when a completed or skipped step is reopened. */
  onStepReopen?: (stepId: string, state: Record<string, SetupStepState>) => void
  /** Label for the final completion button. Defaults to `"Finish setup"`. */
  completeLabel?: string
  /** Called when setup is completed. Return a Promise for pending button feedback. */
  onComplete?: (payload: SetupChecklistCompletion) => unknown
}

export function setupInitialValues(step: SetupStep): SetupValues {
  const result: SetupValues = {}
  for (const field of step.fields) {
    const provided = step.values?.[field.id]
    if (provided !== undefined) {
      result[field.id] = provided
    } else if (field.defaultValue !== undefined) {
      result[field.id] = field.defaultValue
    } else if (field.kind === "toggle") {
      result[field.id] = false
    } else if ((field.kind === "select" || field.kind === "choice") && field.options?.length) {
      result[field.id] = field.options[0].value
    } else {
      result[field.id] = ""
    }
  }
  return result
}

export function setupInitialState(steps: SetupStep[]): Record<string, SetupStepState> {
  const state: Record<string, SetupStepState> = {}
  for (const step of steps) {
    state[step.id] = {
      status: step.status ?? "pending",
      values: setupInitialValues(step),
    }
  }
  return state
}

export function setupInitialDrafts(steps: SetupStep[]): Record<string, SetupValues> {
  const drafts: Record<string, SetupValues> = {}
  for (const step of steps) {
    drafts[step.id] = setupInitialValues(step)
  }
  return drafts
}

export function setupDefaultActiveId(steps: SetupStep[], preferred?: string): string {
  if (preferred && steps.some((step) => step.id === preferred)) return preferred
  const firstPending = steps.find((step) => (step.status ?? "pending") === "pending")
  return firstPending?.id ?? steps[0]?.id ?? ""
}

export function setupValuesEqual(a: SetupValues, b: SetupValues, fields: SetupField[]): boolean {
  for (const field of fields) {
    if (a[field.id] !== b[field.id]) return false
  }
  return true
}

export function setupValidateStep(step: SetupStep, values: SetupValues): Record<string, string> {
  const errors: Record<string, string> = {}
  for (const field of step.fields) {
    if (!field.required) continue
    const value = values[field.id]
    if (field.kind === "toggle") {
      if (value !== true) errors[field.id] = `Enable ${field.label.toLowerCase()}`
    } else if (typeof value !== "string" || !value.trim()) {
      errors[field.id] = `Enter ${field.label.toLowerCase()}`
    }
  }
  return errors
}

export function setupOptionLabel(field: SetupField, value: string | boolean | undefined): string {
  if (typeof value === "boolean") return value ? "On" : "Off"
  if (!value) return ""
  const match = field.options?.find((opt) => opt.value === value)
  return match ? match.label : value
}

export function setupStepSummary(step: SetupStep, entry: SetupStepState | undefined): string {
  if (!entry) return ""
  if (entry.status === "skipped") return "Skipped"
  if (entry.status !== "completed") return ""
  const parts: string[] = []
  for (const field of step.fields) {
    const raw = entry.values[field.id]
    if (field.kind === "toggle") {
      if (raw === true) parts.push(field.label)
    } else {
      const label = setupOptionLabel(field, raw).trim()
      if (label) parts.push(label)
    }
    if (parts.length >= 2) break
  }
  return parts.join(" · ")
}

export function setupProgress(steps: SetupStep[], state: Record<string, SetupStepState>) {
  let completedCount = 0
  let skippedCount = 0
  let requiredTotal = 0
  let requiredDone = 0
  for (const step of steps) {
    const status = state[step.id]?.status ?? "pending"
    if (status === "completed") completedCount += 1
    if (status === "skipped") skippedCount += 1
    if (!step.optional) {
      requiredTotal += 1
      if (status === "completed") requiredDone += 1
    }
  }
  const resolvedCount = completedCount + skippedCount
  const readyToComplete = requiredTotal === 0 ? completedCount > 0 : requiredDone === requiredTotal
  const ratio = steps.length ? completedCount / steps.length : 0
  return {
    total: steps.length,
    completedCount,
    skippedCount,
    resolvedCount,
    requiredTotal,
    requiredDone,
    remainingRequired: Math.max(0, requiredTotal - requiredDone),
    readyToComplete,
    ratio,
  }
}

export function setupNextStepId(
  steps: SetupStep[],
  state: Record<string, SetupStepState>,
  currentId: string,
): string | null {
  const index = steps.findIndex((step) => step.id === currentId)
  for (let i = index + 1; i < steps.length; i += 1) {
    if ((state[steps[i].id]?.status ?? "pending") === "pending") return steps[i].id
  }
  for (let i = 0; i < index; i += 1) {
    if ((state[steps[i].id]?.status ?? "pending") === "pending") return steps[i].id
  }
  return null
}

export function setupCompletionPayload(
  steps: SetupStep[],
  state: Record<string, SetupStepState>,
): SetupChecklistCompletion {
  const completedIds: string[] = []
  const skippedIds: string[] = []
  const valuesByStep: Record<string, SetupValues> = {}
  for (const step of steps) {
    const entry = state[step.id]
    if (!entry) continue
    if (entry.status === "completed") completedIds.push(step.id)
    if (entry.status === "skipped") skippedIds.push(step.id)
    valuesByStep[step.id] = { ...entry.values }
  }
  return { completedIds, skippedIds, valuesByStep }
}

export function setupRailOffset(
  list: HTMLElement | null | undefined,
  stepId: string,
  indicatorHeight = 20,
): number | null {
  if (!list || !stepId) return null
  const items = list.querySelectorAll<HTMLElement>("[data-sd-setup-step]")
  for (const item of items) {
    if (item.getAttribute("data-step-id") === stepId) {
      return Math.round(item.offsetTop + (item.offsetHeight - indicatorHeight) / 2)
    }
  }
  return null
}
