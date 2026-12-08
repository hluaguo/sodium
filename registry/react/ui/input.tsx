"use client"
import type { ComponentProps } from "react"
import { Input as InputPrimitive, InputClear as InputClearPrimitive, InputGroup } from "@ui-sdk/react/input"
import "./input.css"

type InputProps = Omit<ComponentProps<typeof InputPrimitive>, "size"> & {
  /** Height. Defaults to `"md"`. */
  size?: "sm" | "md" | "lg"
}

/**
 * A text field. Give it a label: wrap it in `<label>`, or pass `aria-label`.
 * Agents can read its value and call `setValue` and `clear`.
 */
function Input({ size = "md", ...props }: InputProps) {
  return <InputPrimitive data-size={size} {...props} />
}

/** A button that empties the input in its `InputGroup`. Shows only while there's text. */
function InputClear({ children, ...props }: ComponentProps<typeof InputClearPrimitive>) {
  return (
    <InputClearPrimitive aria-label="Clear" {...props}>
      {children ?? (
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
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
