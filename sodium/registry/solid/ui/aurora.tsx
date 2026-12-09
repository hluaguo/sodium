import { createParts } from "@ui-sdk/solid/primitive"
import type { JSX } from "@solidjs/web"
import { auroraPrimitive, type AuroraOptions } from "@/lib/sodium-aurora"
import "./aurora.css"

export type AuroraProps = AuroraOptions & { children?: JSX.Element; label?: string; style?: JSX.CSSProperties }
const { Root } = createParts(auroraPrimitive, { root: "div" })
export function Aurora(props: AuroraProps) {
  return (
    <Root
      style={props.style}
      edge={props.edge}
      intensity={props.intensity}
      paused={props.paused}
      defaultPaused={props.defaultPaused}
      onPausedChange={props.onPausedChange}
      aria-label={props.label ?? "Aurora"}
    >
      <div data-sd-aurora-field="" aria-hidden="true">
        <div data-sd-aurora-layer="" />
        <div data-sd-aurora-layer="" />
      </div>
      {props.children}
    </Root>
  )
}
