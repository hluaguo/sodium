import { createSignal, omit, Show } from "solid-js"
import { NumberInput, NumberInputControl, NumberInputScrubArea, createNumberInputController, type NumberInputValueChangeReason } from "@ui-sdk/solid/number-input"
import type { ChangeDetails } from "@ui-sdk/core"
import { ScrubDrag, scrubDetails, scrubStep } from "@/lib/sodium-scrub-value"
import "./scrub-value.css"

export type ScrubValueProps = Omit<Parameters<typeof NumberInput>[0], "children" | "controller" | "largeStep"> & {
  label: string
  unit?: string
  pixelsPerStep?: number
}

export function ScrubValue(props: ScrubValueProps) {
  const rest = omit(props, "label", "unit", "pixelsPerStep", "value", "defaultValue", "onValueChange")
  const controller = createNumberInputController()
  const drag = new ScrubDrag()
  const [local, setLocal] = createSignal(() => props.defaultValue ?? null)
  const [scrubbing, setScrubbing] = createSignal(false)
  let pendingKey: KeyboardEvent | undefined
  const value = () => props.value === undefined ? local() : props.value
  const change = (next: number | null, details: ChangeDetails<NumberInputValueChangeReason>) => {
    props.onValueChange?.(next, details)
    if (!details.canceled) setLocal(next)
  }
  const locked = (el: HTMLElement) => props.disabled || props.readOnly || !!el.closest('[data-slot="number-input"][data-disabled]')
  const update = (steps: number, fine: boolean, details: ChangeDetails<"scrub" | "step-key">) => {
    const next = scrubStep(value(), steps, fine, props)
    if (next === value()) return
    change(next, details)
    if (!details.canceled && details.reason === "step-key") pendingKey = details.event
  }
  const commitKey = () => {
    if (!pendingKey) return
    const event = pendingKey
    pendingKey = undefined
    props.onValueCommit?.(value(), { reason: "step-key", source: "keyboard", event })
  }
  const finish = (event: PointerEvent) => {
    const result = drag.finish(event, value())
    if (!result) return
    setScrubbing(false)
    if (!result.moved && event.type === "pointerup") controller.focus()
    if (result.changed) {
      const { reason, source } = scrubDetails("scrub", event)
      props.onValueCommit?.(value(), { reason, source, event })
    }
  }
  return <div data-slot="scrub-value" data-scrubbing={scrubbing() ? "" : undefined}>
    <NumberInput {...rest} value={value()} defaultValue={props.value === undefined ? props.defaultValue ?? null : props.defaultValue}
      onValueChange={change} controller={controller}>
      <NumberInputScrubArea aria-hidden="true"
        onPointerDown={(event) => {
          if (!locked(event.currentTarget) && drag.start(event.currentTarget, event, value())) setScrubbing(true)
        }}
        onPointerMove={(event) => {
          const steps = drag.move(event, props.pixelsPerStep)
          if (steps && !locked(event.currentTarget)) update(steps, event.shiftKey || event.altKey, scrubDetails("scrub", event))
        }}
        onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}>
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 8h12M5 5 2 8l3 3m6-6 3 3-3 3" /></svg>
        {props.label}
      </NumberInputScrubArea>
      <div data-sd-scrub-field="">
        <NumberInputControl aria-label={props.label} role="spinbutton" aria-valuenow={value() ?? undefined} aria-valuemin={props.min} aria-valuemax={props.max} inputmode="decimal" onKeyDown={(event) => {
          if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key) || event.ctrlKey || event.metaKey || event.isComposing) return
          // The native field handles vertical and Alt steps. Shift and horizontal
          // arrows use the same precision grid as the scrub area.
          if (!event.shiftKey && (event.key === "ArrowUp" || event.key === "ArrowDown")) return
          event.preventDefault()
          if (locked(event.currentTarget)) return
          update(event.key === "ArrowRight" || event.key === "ArrowUp" ? 1 : -1, event.shiftKey || event.altKey, scrubDetails("step-key", event))
        }} onKeyUp={commitKey} onBlur={commitKey} />
        <Show when={props.unit}><span aria-hidden="true">{props.unit}</span></Show>
      </div>
    </NumberInput>
  </div>
}
