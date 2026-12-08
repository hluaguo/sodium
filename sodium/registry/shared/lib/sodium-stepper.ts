/** IDs are unique within a stepper and stay stable when steps are reordered. */
export type StepperStep<Content = unknown> = {
  id: string
  title: string
  summary?: string
  content?: Content
}

export type StepperOrientation = "horizontal" | "vertical"

export type StepperOptions<Content> = {
  steps: readonly StepperStep<Content>[]
  value?: string
  defaultValue?: string
  onValueChange?: (id: string) => void
  completed?: readonly string[]
  defaultCompleted?: readonly string[]
  onCompletedChange?: (ids: string[]) => void
  onComplete?: () => void
  orientation?: StepperOrientation
  /** Require earlier steps to be completed before jumping ahead. */
  linear?: boolean
  label?: string
}

export function stepProgressRatio(index: number, count: number) {
  return count <= 1 ? 0 : Math.max(0, Math.min(1, index / (count - 1)))
}

export function stepStatus(id: string, active: string | undefined, completed: readonly string[]) {
  if (completed.includes(id)) return "completed"
  return id === active ? "active" : "upcoming"
}

export function stepDirection(from: number, to: number): 1 | -1 | 0 {
  if (from < 0 || to < 0 || from === to) return 0
  return to > from ? 1 : -1
}

export function nextStepId(steps: readonly StepperStep[], id: string) {
  const index = steps.findIndex((step) => step.id === id)
  return index < 0 ? undefined : steps[index + 1]?.id
}

export function prevStepId(steps: readonly StepperStep[], id: string) {
  const index = steps.findIndex((step) => step.id === id)
  return steps[index - 1]?.id
}

export function stepKeyIndex(key: string, index: number, last: number) {
  if (key === "Home") return 0
  if (key === "End") return last
  if (key === "ArrowLeft" || key === "ArrowUp") return Math.max(0, index - 1)
  if (key === "ArrowRight" || key === "ArrowDown") return Math.min(last, index + 1)
  return undefined
}

export function lastReachableStep(
  steps: readonly StepperStep[],
  completed: readonly string[],
  linear: boolean,
  active: number,
) {
  const firstIncomplete = linear ? steps.findIndex((step) => !completed.includes(step.id)) : -1
  return firstIncomplete < 0 ? steps.length - 1 : Math.max(active, firstIncomplete)
}
