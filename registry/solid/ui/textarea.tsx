import { omit } from "solid-js"
import { Textarea as TextareaPrimitive } from "@ui-sdk/solid/textarea"
import "./textarea.css"

type TextareaProps = Parameters<typeof TextareaPrimitive>[0] & {
  /** Grow with the text, between `rows` and the max height. Pure CSS (`field-sizing`). Defaults to `true`. */
  autosize?: boolean
}

/** A multi-line text field. Agents read its value and call `setValue` and `clear`. */
function Textarea(props: TextareaProps) {
  const rest = omit(props, "autosize")
  return <TextareaPrimitive rows={3} data-autosize={props.autosize === false ? undefined : ""} {...rest} />
}

export { Textarea }
export type { TextareaProps }
