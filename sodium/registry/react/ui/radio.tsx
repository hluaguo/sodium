"use client"
import type { ComponentProps } from "react"
import { Radio as RadioPrimitive, RadioGroup as RadioGroupPrimitive, RadioIndicator } from "@ui-sdk/react/radio"
import "./radio.css"

function Radio({ children: _, ...props }: ComponentProps<typeof RadioPrimitive>) {
  return (
    <RadioPrimitive {...props}>
      <RadioIndicator keepMounted />
    </RadioPrimitive>
  )
}

function RadioGroup({
  orientation = "vertical",
  ...props
}: ComponentProps<typeof RadioGroupPrimitive> & { orientation?: "vertical" | "horizontal" }) {
  return <RadioGroupPrimitive data-orientation={orientation} {...props} />
}

export { Radio, RadioGroup }
