import { omit } from "solid-js"
import { Checkbox as CheckboxPrimitive, CheckboxGroup, CheckboxIndicator } from "@ui-sdk/solid/checkbox"
import "./checkbox.css"

type CheckboxProps = Parameters<typeof CheckboxPrimitive>[0]

/**
 * A checkbox with its check mark built in. Label it by wrapping it in a `<label>`.
 * Supports `"indeterminate"` and parent checkboxes inside a `CheckboxGroup`.
 */
function Checkbox(props: CheckboxProps) {
  const rest = omit(props, "children")
  return (
    <CheckboxPrimitive {...rest}>
      <CheckboxIndicator keepMounted aria-hidden="true">
        <svg
          data-show="checked"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="2.25"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="m3.5 8.5 3 3 6-7" />
        </svg>
        <svg
          data-show="indeterminate"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="2.25"
          stroke-linecap="round"
        >
          <path d="M4 8h8" />
        </svg>
      </CheckboxIndicator>
    </CheckboxPrimitive>
  )
}

export { Checkbox, CheckboxGroup }
export type { CheckboxProps }
