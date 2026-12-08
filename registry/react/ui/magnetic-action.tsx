"use client"
import { createParts } from "@ui-sdk/react/primitive"
import "./magnetic-action.css"
import { magneticActionPrimitive, type MagneticActionProps } from "@/lib/sodium-magnetic-action"

export type { MagneticActionProps }
const { Root } = createParts(magneticActionPrimitive, { root: "button" })
export function MagneticAction(props: MagneticActionProps) {
  return (
    <Root
      disabled={props.disabled}
      strength={props.strength}
      onAction={props.onAction}
      data-variant={props.variant ?? "outline"}
      aria-label={props.label}
    >
      <span data-sd-magnetic-surface="">{props.label}</span>
    </Root>
  )
}
