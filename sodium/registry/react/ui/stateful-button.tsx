"use client"
import { createParts } from "@ui-sdk/react/primitive"
import "./stateful-button.css"
import { statefulButtonPrimitive, type ActionControlOptions } from "@/lib/sodium-stateful-button"

export type StatefulButtonProps = ActionControlOptions & {
  label?: string
  loadingLabel?: string
  successLabel?: string
  errorLabel?: string
}
export type { ActionState } from "@/lib/sodium-stateful-button"
const { Root } = createParts(statefulButtonPrimitive, { root: "button" })
export function StatefulButton(props: StatefulButtonProps) {
  return (
    <Root state={props.state} disabled={props.disabled} onAction={props.onAction} aria-label={props.label ?? "Save"}>
      {(state) => (
        <>
          <span data-sd-stateful-labels="" aria-hidden="true">
            <span data-sd-action-label="idle">{props.label ?? "Save"}</span>
            <span data-sd-action-label="loading">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                <path d="M20 12a8 8 0 1 1-8-8" />
              </svg>
              {props.loadingLabel ?? "Saving…"}
            </span>
            <span data-sd-action-label="success">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m5 12 4 4L19 6" />
              </svg>
              {props.successLabel ?? "Saved"}
            </span>
            <span data-sd-action-label="error">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                <path d="m7 7 10 10M17 7 7 17" />
              </svg>
              {props.errorLabel ?? "Try again"}
            </span>
          </span>
          <span data-sd-stateful-announcement="" aria-live="polite">
            {state.value === "loading"
              ? (props.loadingLabel ?? "Saving…")
              : state.value === "success"
                ? (props.successLabel ?? "Saved")
                : state.value === "error"
                  ? (props.errorLabel ?? "Try again")
                  : ""}
          </span>
        </>
      )}
    </Root>
  )
}
