"use client"
import { createParts } from "@ui-sdk/react/primitive"
import type { CSSProperties, ReactNode } from "react"
import { signalFieldPrimitive, type SignalFieldOptions } from "@/lib/sodium-signal-field"
import "./signal-field.css"

export type SignalFieldProps = SignalFieldOptions & {
  children?: ReactNode
  label?: string
  style?: CSSProperties & { [key: `--${string}`]: string | number | undefined }
}
const { Root } = createParts(signalFieldPrimitive, { root: "div" })
export function SignalField(props: SignalFieldProps) {
  return (
    <Root
      style={props.style}
      paused={props.paused}
      defaultPaused={props.defaultPaused}
      onPausedChange={props.onPausedChange}
      aria-label={props.label ?? "Signal field"}
    >
      <div data-sd-signal-field="" aria-hidden="true">
        <div data-sd-signal-trace="">
          <div data-sd-signal-head="" />
        </div>
        <div data-sd-signal-trace="">
          <div data-sd-signal-head="" />
        </div>
        <div data-sd-signal-trace="">
          <div data-sd-signal-head="" />
        </div>
        <div data-sd-signal-trace="">
          <div data-sd-signal-head="" />
        </div>
      </div>
      {props.children}
    </Root>
  )
}
