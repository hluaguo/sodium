import { omit } from "solid-js"
import { Input as InputPrimitive, InputClear as InputClearPrimitive, InputGroup } from "@ui-sdk/solid/input"
import "./input.css"

type InputProps = Parameters<typeof InputPrimitive>[0] & {
  /** Height. Defaults to `"md"`. */
  size?: "sm" | "md" | "lg"
}

/**
 * A text field. Give it a label: wrap it in `<label>`, or pass `aria-label`.
 * Agents can read its value and call `setValue` and `clear`.
 */
function Input(props: InputProps) {
  const rest = omit(props, "size")
  return <InputPrimitive data-size={props.size ?? "md"} {...rest} />
}

/** A button that empties the input in its `InputGroup`. Shows only while there's text. */
function InputClear(props: Parameters<typeof InputClearPrimitive>[0]) {
  return (
    <InputClearPrimitive aria-label="Clear" {...props}>
      {props.children ?? (
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <path d="m4.5 4.5 7 7m0-7-7 7" />
        </svg>
      )}
    </InputClearPrimitive>
  )
}

export { Input, InputClear, InputGroup }
export type { InputProps }
