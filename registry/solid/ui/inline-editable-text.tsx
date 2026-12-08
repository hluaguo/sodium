import type { ChangeDetails } from "@ui-sdk/core"
import { createInputController, type InputValueChangeReason } from "@ui-sdk/core/input"
import { createSignal } from "solid-js"
import { Input } from "./input"
import "./inline-editable-text.css"

export type InlineEditableTextProps = {
  value?: string
  defaultValue?: string
  label?: string
  placeholder?: string
  disabled?: boolean
  onValueChange?: (value: string, details: ChangeDetails<InputValueChangeReason>) => void
  onCommit?: (value: string) => void
}

export function InlineEditableText(props: InlineEditableTextProps) {
  const [local, setLocal] = createSignal(() => props.defaultValue ?? "")
  const controller = createInputController()
  const value = () => props.value ?? local()
  let baseline = ""
  let canceled = false
  return (
    <div data-slot="inline-editable-text">
      <Input
        controller={controller}
        aria-label={props.label ?? "Editable text"}
        value={value()}
        placeholder={props.placeholder ?? "Add a title"}
        disabled={props.disabled}
        onValueChange={(next, details) => {
          props.onValueChange?.(next, details)
          if (details.canceled) return
          setLocal(next)
          if (details.source === "agent") {
            baseline = next
            props.onCommit?.(next)
          }
        }}
        onFocus={() => {
          baseline = value()
          canceled = false
        }}
        onBlur={(event) => {
          if (!canceled && event.currentTarget.value !== baseline) props.onCommit?.(event.currentTarget.value)
          canceled = false
        }}
        onKeyDown={(event) => {
          if (event.isComposing) return
          if (event.key === "Enter") {
            event.preventDefault()
            event.currentTarget.blur()
          }
          if (event.key === "Escape") {
            event.preventDefault()
            canceled = true
            controller.setValue(baseline, { event })
            event.currentTarget.blur()
          }
        }}
      />
      <svg data-sd-inline-pencil="" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true">
        <path d="m3 11 8-8 2 2-8 8H3v-2Zm6-6 2 2" stroke-width="1.5" stroke-linejoin="round" />
      </svg>
    </div>
  )
}
