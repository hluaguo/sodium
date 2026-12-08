"use client"
import type { ComponentProps } from "react"
import { Checkbox as CheckboxPrimitive, CheckboxGroup, CheckboxIndicator } from "@ui-sdk/react/checkbox"
import "./checkbox.css"

type CheckboxProps = ComponentProps<typeof CheckboxPrimitive>

/**
 * A checkbox with its check mark built in. Label it by wrapping it in a `<label>`.
 * Supports `"indeterminate"` and parent checkboxes inside a `CheckboxGroup`.
 */
function Checkbox({ children: _, ...props }: CheckboxProps) {
  return (
    <CheckboxPrimitive {...props}>
      <CheckboxIndicator keepMounted aria-hidden="true">
        <svg
          data-show="checked"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m3.5 8.5 3 3 6-7" />
        </svg>
        <svg
          data-show="indeterminate"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.25"
          strokeLinecap="round"
        >
          <path d="M4 8h8" />
        </svg>
      </CheckboxIndicator>
    </CheckboxPrimitive>
  )
}

export { Checkbox, CheckboxGroup }
export type { CheckboxProps }
