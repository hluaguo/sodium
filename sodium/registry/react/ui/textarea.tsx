"use client"
import type { ComponentProps } from "react"
import { Textarea as TextareaPrimitive } from "@ui-sdk/react/textarea"
import "./textarea.css"

type TextareaProps = ComponentProps<typeof TextareaPrimitive> & {
  /** Grow with the text, between `rows` and the max height. Pure CSS (`field-sizing`). Defaults to `true`. */
  autosize?: boolean
}

/** A multi-line text field. Agents read its value and call `setValue` and `clear`. */
function Textarea({ autosize = true, ...props }: TextareaProps) {
  return <TextareaPrimitive rows={3} data-autosize={autosize ? "" : undefined} {...props} />
}

export { Textarea }
export type { TextareaProps }
