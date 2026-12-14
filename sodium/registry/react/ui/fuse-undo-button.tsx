"use client"
import { createParts } from "@ui-sdk/react/primitive"
import type { CSSProperties } from "react"
import "./fuse-undo-button.css"
import { fuseUndoPrimitive, type UndoControlOptions } from "@/lib/sodium-fuse-undo-button"

export type FuseUndoButtonProps = UndoControlOptions & {
  label?: string
  undoLabel?: string
  committedLabel?: string
}
const { Root, Trigger, ConfirmButton } = createParts(fuseUndoPrimitive, {
  root: "div",
  trigger: "button",
  confirmButton: "button",
})
export function FuseUndoButton(props: FuseUndoButtonProps) {
  return (
    <Root
      duration={props.duration}
      resetKey={props.resetKey}
      disabled={props.disabled}
      onArm={props.onArm}
      onCommit={props.onCommit}
      onCancel={props.onCancel}
      onReset={props.onReset}
      aria-label={props.label ?? "Confirm action"}
      style={{ "--sd-duration-fuse": (props.duration ?? 5000) + "ms" } as CSSProperties}
    >
      {(state) => (
        <>
          <Trigger
            aria-label={
              state.value === "armed"
                ? (props.undoLabel ?? "Undo")
                : state.value === "committed"
                  ? (props.committedLabel ?? "Committed")
                  : (props.label ?? "Confirm action") + " (arm)"
            }
            aria-keyshortcuts="Escape End"
          >
            <span data-sd-fuse-fill="" aria-hidden="true" />
            <span data-sd-fuse-labels="" aria-hidden="true">
              <span data-sd-fuse-label="idle">{props.label ?? "Confirm action"}</span>
              <span data-sd-fuse-label="armed">{props.undoLabel ?? "Undo"}</span>
              <span data-sd-fuse-label="committed">{props.committedLabel ?? "Committed"}</span>
            </span>
          </Trigger>
          <ConfirmButton
            aria-hidden={state.value !== "armed" ? "true" : undefined}
            tabIndex={state.value === "armed" ? undefined : -1}
          >
            Confirm now
          </ConfirmButton>
          <span data-sd-fuse-announcement="" aria-live="polite">
            {state.value === "armed"
              ? "Undo available. Press Escape to cancel or End to confirm."
              : state.value === "committed"
                ? (props.committedLabel ?? "Committed")
                : ""}
          </span>
        </>
      )}
    </Root>
  )
}
