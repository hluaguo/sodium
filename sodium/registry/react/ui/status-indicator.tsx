"use client"
import { createParts } from "@ui-sdk/react/primitive"
import { statusIndicatorPrimitive, statusLabels, type Status } from "@/lib/sodium-status-indicator"
import "./status-indicator.css"

const { Root } = createParts(statusIndicatorPrimitive, { root: "span" })
export type { Status }
export type StatusIndicatorProps = { status: Status; label?: string; dotOnly?: boolean }
export function StatusIndicator(props: StatusIndicatorProps) {
  return (
    <Root
      role="status"
      value={props.status}
      aria-label={props.label ?? statusLabels[props.status]}
      data-dot-only={props.dotOnly ? "" : undefined}
    >
      <span data-sd-status-dot="" aria-hidden="true" />
      <span data-sd-status-label="">{props.label ?? statusLabels[props.status]}</span>
    </Root>
  )
}
