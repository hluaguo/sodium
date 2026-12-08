"use client"
import type { ChangeDetails } from "@ui-sdk/core"
import { createInputController, type InputValueChangeReason } from "@ui-sdk/core/input"
import { useState, useRef } from "react"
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
  const [local, setLocal] = useState(props.defaultValue ?? "")
  const [controller] = useState(createInputController)
  const value = () => props.value ?? local
  const baselineRef = useRef("")
  const canceledRef = useRef(false)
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
            baselineRef.current = next
            props.onCommit?.(next)
          }
        }}
        onFocus={() => {
          baselineRef.current = value()
          canceledRef.current = false
        }}
        onBlur={(event) => {
          if (!canceledRef.current && event.currentTarget.value !== baselineRef.current)
            props.onCommit?.(event.currentTarget.value)
          canceledRef.current = false
        }}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return
          if (event.key === "Enter") {
            event.preventDefault()
            event.currentTarget.blur()
          }
          if (event.key === "Escape") {
            event.preventDefault()
            canceledRef.current = true
            controller.setValue(baselineRef.current, { event: event.nativeEvent })
            event.currentTarget.blur()
          }
        }}
      />
      <svg data-sd-inline-pencil="" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true">
        <path d="m3 11 8-8 2 2-8 8H3v-2Zm6-6 2 2" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    </div>
  )
}
