import { createParts } from "@ui-sdk/solid/primitive"
import type { JSX } from "@solidjs/web"
import { signalFieldPrimitive, type SignalFieldOptions } from "@/lib/sodium-signal-field"
import "./signal-field.css"

export type SignalFieldProps = SignalFieldOptions & {
  children?: JSX.Element
  label?: string
  style?: JSX.CSSProperties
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
