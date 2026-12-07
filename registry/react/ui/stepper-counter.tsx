"use client"

import { createParts } from "@ui-sdk/react/primitive"
import { stepperCounterPrimitive, type StepperCounterOptions } from "@/lib/sodium-stepper-counter"
import "./stepper-counter.css"

const { Root, Counter, Increment, Decrement } = createParts(stepperCounterPrimitive, {
  root: "div", counter: "span", increment: "button", decrement: "button",
})

export type StepperCounterProps = StepperCounterOptions & { label?: string }

export function StepperCounter({ label, ...rest }: StepperCounterProps) {
  return <Root {...rest} aria-label={label ?? "Quantity"}>
    <Decrement aria-label={`Decrease ${label ?? "quantity"}`}>
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="M3 8h10" /></svg>
    </Decrement>
    <Counter aria-label={label ?? "Quantity"}>
      {(state) => <span data-sd-counter-window="" aria-hidden="true"><span data-sd-counter-digits="">{state.value}</span></span>}
    </Counter>
    <Increment aria-label={`Increase ${label ?? "quantity"}`}>
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="M3 8h10M8 3v10" /></svg>
    </Increment>
  </Root>
}
