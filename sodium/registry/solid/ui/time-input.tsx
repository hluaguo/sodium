import { omit } from "solid-js"
import { TimeInput as Primitive, TimeInputSegment, createTimeInputController } from "@ui-sdk/solid/time-input"
import "./time-input.css"

export type TimeInputProps = Parameters<typeof Primitive>[0] & { size?: "sm" | "md" | "lg" }

export function TimeInput(props: TimeInputProps) {
  const rest = omit(props, "size")
  return <Primitive data-size={props.size ?? "md"} {...rest} />
}

export { TimeInputSegment, createTimeInputController }
