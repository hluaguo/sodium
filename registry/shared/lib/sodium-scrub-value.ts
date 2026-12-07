import type { ChangeDetails, ChangeSource } from "@ui-sdk/core"

export type ScrubRange = { min?: number; max?: number; step?: number; smallStep?: number; pixelsPerStep?: number }
type ScrubReason = "scrub" | "step-key"

/** Snap to the applicable grid without floating-point tails. */
export function scrubStep(value: number | null, steps: number, fine: boolean, range: ScrubRange) {
  const min = range.min ?? -Infinity
  const max = range.max ?? Infinity
  const step = range.step && range.step > 0 ? range.step : 1
  const size = fine ? (range.smallStep && range.smallStep > 0 ? range.smallStep : step / 10) : step
  const anchor = Number.isFinite(min) ? min : 0
  const current = ((value ?? 0) - anchor) / size
  const base = steps > 0 ? Math.floor(current + 1e-9) : Math.ceil(current - 1e-9)
  return Math.min(max, Math.max(min, Number((anchor + (base + steps) * size).toPrecision(12))))
}

/** Native pointer capture keeps the scrub active outside its label. */
export class ScrubDrag {
  private pointer: number | undefined
  private lastX = 0
  private remainder = 0
  private startedValue: number | null = null
  private moved = false

  start(el: HTMLElement, event: PointerEvent, value: number | null) {
    if (event.button !== 0 || this.pointer !== undefined) return false
    event.preventDefault()
    el.setPointerCapture(event.pointerId)
    this.pointer = event.pointerId
    this.lastX = event.clientX
    this.remainder = 0
    this.startedValue = value
    this.moved = false
    return true
  }

  move(event: PointerEvent, pixelsPerStep = 8) {
    if (event.pointerId !== this.pointer) return 0
    const distance = event.clientX - this.lastX
    this.lastX = event.clientX
    this.remainder += distance
    const size = Math.max(1, pixelsPerStep)
    const steps = Math.trunc(this.remainder / size)
    this.remainder -= steps * size
    if (steps) this.moved = true
    return steps
  }

  finish(event: PointerEvent, value: number | null) {
    if (event.pointerId !== this.pointer) return
    this.pointer = undefined
    return { moved: this.moved, changed: this.startedValue !== value }
  }
}

export function scrubDetails(reason: "scrub", event: PointerEvent): ChangeDetails<"scrub">
export function scrubDetails(reason: "step-key", event: KeyboardEvent): ChangeDetails<"step-key">
export function scrubDetails(reason: ScrubReason, event: PointerEvent | KeyboardEvent): ChangeDetails<ScrubReason> {
  let canceled = false
  const source: ChangeSource = "pointerType" in event
    ? event.pointerType === "touch" ? "touch" : event.pointerType === "pen" ? "pen" : "mouse"
    : "keyboard"
  const cancel = () => { canceled = true }
  return reason === "scrub"
    ? { reason, event: event as PointerEvent, source, cancel, get canceled() { return canceled } }
    : { reason, event: event as KeyboardEvent, source, cancel, get canceled() { return canceled } }
}
