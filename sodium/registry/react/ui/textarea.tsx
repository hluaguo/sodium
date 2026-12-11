"use client"
import type { ComponentProps } from "react"
import { Textarea as TextareaPrimitive } from "@ui-sdk/react/textarea"
import "./textarea.css"

type TextareaProps = ComponentProps<typeof TextareaPrimitive> & {
  autosize?: boolean
}

function Textarea({ autosize = true, ...props }: TextareaProps) {
  return <TextareaPrimitive rows={3} data-autosize={autosize ? "" : undefined} {...props} />
}

export { Textarea }
export type { TextareaProps }
