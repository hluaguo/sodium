import { For } from "solid-js"
import { createParts } from "@ui-sdk/solid/primitive"
import type { JSX } from "@solidjs/web"
import { signalFieldPrimitive, signalTraceMask, type SignalFieldOptions } from "@/lib/sodium-signal-field"
import "./signal-field.css"

export type SignalFieldProps = SignalFieldOptions & {
  children?: JSX.Element
  label?: string
  traceWidth?: number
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
        <For each={[0, 1, 2, 3]}>
          {(index) => (
            <div data-sd-signal-trace="" style={{ "--_trace": signalTraceMask(index, props.traceWidth) }}>
              <div data-sd-signal-head="" />
            </div>
          )}
        </For>
      </div>
      {props.children}
    </Root>
  )
}
