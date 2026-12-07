"use client"
import type { ComponentProps } from "react"
import { TimeInput as Primitive, TimeInputSegment, createTimeInputController } from "@ui-sdk/react/time-input"
import "./time-input.css"

export type TimeInputProps = ComponentProps<typeof Primitive> & { size?: "sm" | "md" | "lg" }

export function TimeInput({ size = "md", ...props }: TimeInputProps) {
  
  return <Primitive data-size={size} {...props} />
}

export { TimeInputSegment, createTimeInputController }
