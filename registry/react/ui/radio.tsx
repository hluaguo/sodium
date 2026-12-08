"use client"
import type { ComponentProps } from "react"
import { Radio as RadioPrimitive, RadioGroup as RadioGroupPrimitive, RadioIndicator } from "@ui-sdk/react/radio"
import "./radio.css"

/** One option in a `RadioGroup`, with its dot built in. Label it by wrapping it in a `<label>`. */
function Radio({ children: _, ...props }: ComponentProps<typeof RadioPrimitive>) {
  return (
    <RadioPrimitive {...props}>
      <RadioIndicator keepMounted />
    </RadioPrimitive>
  )
}

/** Holds the radios. Arrow keys move between them in either direction. */
function RadioGroup({
  orientation = "vertical",
  ...props
}: ComponentProps<typeof RadioGroupPrimitive> & { orientation?: "vertical" | "horizontal" }) {
  return <RadioGroupPrimitive data-orientation={orientation} {...props} />
}

export { Radio, RadioGroup }
