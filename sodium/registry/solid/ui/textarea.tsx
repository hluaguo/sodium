import { omit } from "solid-js"
import { Textarea as TextareaPrimitive } from "@ui-sdk/solid/textarea"
import "./textarea.css"

type TextareaProps = Parameters<typeof TextareaPrimitive>[0] & {
  autosize?: boolean
}

function Textarea(props: TextareaProps) {
  const rest = omit(props, "autosize")
  return <TextareaPrimitive rows={3} data-autosize={props.autosize === false ? undefined : ""} {...rest} />
}

export { Textarea }
export type { TextareaProps }
