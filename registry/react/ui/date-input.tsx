"use client"
import type { ComponentProps } from "react"
import { DateInput as Primitive, DateInputSegment, createDateInputController } from "@ui-sdk/react/date-input"
import "./date-input.css"

export type DateInputProps = ComponentProps<typeof Primitive> & { size?: "sm" | "md" | "lg" }

export function DateInput({ size = "md", ...props }: DateInputProps) {
  
  return <Primitive data-size={size} {...props} />
}

export { DateInputSegment, createDateInputController }
