"use client"

import { useRef, useState } from "react"
import { NumberInput, NumberInputControl, NumberInputScrubArea, createNumberInputController, type NumberInputValueChangeReason } from "@ui-sdk/react/number-input"
import type { ChangeDetails } from "@ui-sdk/core"
import { ScrubDrag, scrubDetails, scrubStep } from "@/lib/sodium-scrub-value"
import "./scrub-value.css"

export type ScrubValueProps = Omit<Parameters<typeof NumberInput>[0], "children" | "controller" | "largeStep"> & {
  label: string
  unit?: string
  pixelsPerStep?: number
}

export function ScrubValue({ label, unit, pixelsPerStep, value: controlled, defaultValue, onValueChange, ...props }: ScrubValueProps) {
  const [controller] = useState(createNumberInputController)
  const [drag] = useState(() => new ScrubDrag())
  const [local, setLocal] = useState(defaultValue ?? null)
  const [scrubbing, setScrubbing] = useState(false)
  const pendingKey = useRef<KeyboardEvent | undefined>(undefined)
  const value = controlled === undefined ? local : controlled
  const change = (next: number | null, details: ChangeDetails<NumberInputValueChangeReason>) => {
    onValueChange?.(next, details)
    if (!details.canceled) setLocal(next)
  }
  const locked = (el: HTMLElement) => props.disabled || props.readOnly || !!el.closest('[data-slot="number-input"][data-disabled]')
  const update = (steps: number, fine: boolean, details: ChangeDetails<"scrub" | "step-key">) => {
    const next = scrubStep(value, steps, fine, props)
    if (next === value) return
    change(next, details)
    if (!details.canceled && details.reason === "step-key") pendingKey.current = details.event
  }
  const commitKey = () => {
    if (!pendingKey.current) return
    const event = pendingKey.current
    pendingKey.current = undefined
    props.onValueCommit?.(value, { reason: "step-key", source: "keyboard", event })
  }
  const finish = (event: PointerEvent) => {
    const result = drag.finish(event, value)
    if (!result) return
    setScrubbing(false)
    if (!result.moved && event.type === "pointerup") controller.focus()
    if (result.changed) {
      const { reason, source } = scrubDetails("scrub", event)
      props.onValueCommit?.(value, { reason, source, event })
    }
  }
  return <div data-slot="scrub-value" data-scrubbing={scrubbing ? "" : undefined}>
    <NumberInput {...props} value={value} defaultValue={controlled === undefined ? defaultValue ?? null : defaultValue}
      onValueChange={change} controller={controller}>
      <NumberInputScrubArea aria-hidden="true"
        onPointerDown={(event) => {
          if (!locked(event.currentTarget) && drag.start(event.currentTarget, event.nativeEvent, value)) {
            event.preventDefault()
            setScrubbing(true)
          }
        }}
        onPointerMove={(event) => {
          const steps = drag.move(event.nativeEvent, pixelsPerStep)
          if (steps && !locked(event.currentTarget)) update(steps, event.shiftKey || event.altKey, scrubDetails("scrub", event.nativeEvent))
        }}
        onPointerUp={event => finish(event.nativeEvent)} onPointerCancel={event => finish(event.nativeEvent)} onLostPointerCapture={event => finish(event.nativeEvent)}>
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 8h12M5 5 2 8l3 3m6-6 3 3-3 3" /></svg>
        {label}
      </NumberInputScrubArea>
      <div data-sd-scrub-field="">
        <NumberInputControl aria-label={label} role="spinbutton" aria-valuenow={value ?? undefined} aria-valuemin={props.min} aria-valuemax={props.max} inputMode="decimal" onKeyDown={(event) => {
          if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key) || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing) return
          if (!event.shiftKey && (event.key === "ArrowUp" || event.key === "ArrowDown")) return
          event.preventDefault()
          if (locked(event.currentTarget)) return
          update(event.key === "ArrowRight" || event.key === "ArrowUp" ? 1 : -1, event.shiftKey || event.altKey, scrubDetails("step-key", event.nativeEvent))
        }} onKeyUp={commitKey} onBlur={commitKey} />
        {unit && <span aria-hidden="true">{unit}</span>}
      </div>
    </NumberInput>
  </div>
}
