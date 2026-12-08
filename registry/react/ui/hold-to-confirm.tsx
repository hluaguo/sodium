"use client"
import { createParts } from "@ui-sdk/react/primitive"
import "./hold-to-confirm.css"
import { holdToConfirmPrimitive } from "@/lib/sodium-hold-to-confirm"

const { Root } = createParts(holdToConfirmPrimitive, { root: "button" })
export type HoldToConfirmProps = {
  label?: string
  confirmedLabel?: string
  disabled?: boolean
  onConfirm?: () => void
  variant?: "danger" | "neutral"
}
export function HoldToConfirm(props: HoldToConfirmProps) {
  return (
    <Root
      disabled={props.disabled}
      onConfirm={props.onConfirm}
      data-variant={props.variant ?? "danger"}
      aria-label={props.label ?? "Hold to confirm"}
      data-agent-confirm="A person must hold this control to confirm."
    >
      {(state) => (
        <>
          <span data-sd-hold-fill="" aria-hidden="true" />
          <span data-sd-hold-content="" aria-live="polite">
            {state.value === "confirmed"
              ? (props.confirmedLabel ?? "Confirmed")
              : state.value === "armed"
                ? "Press again to confirm"
                : state.value === "holding"
                  ? "Keep holding…"
                  : (props.label ?? "Hold to confirm")}
          </span>
        </>
      )}
    </Root>
  )
}
