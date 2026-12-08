import { omit } from "solid-js"
import { DateInput as Primitive, DateInputSegment, createDateInputController } from "@ui-sdk/solid/date-input"
import "./date-input.css"

export type DateInputProps = Parameters<typeof Primitive>[0] & { size?: "sm" | "md" | "lg" }

export function DateInput(props: DateInputProps) {
  const rest = omit(props, "size")
  return <Primitive data-size={props.size ?? "md"} {...rest} />
}

export { DateInputSegment, createDateInputController }
