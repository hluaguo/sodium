"use client"
import { createParts } from "@ui-sdk/react/primitive"
import "./copy-button.css"
import { copyButtonPrimitive, type CopyControlOptions } from "@/lib/sodium-copy-button"

export type CopyButtonProps = CopyControlOptions & {
  label?: string
  "aria-label"?: string
  copiedLabel?: string
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger" | "accent"
  size?: "sm" | "md" | "lg" | "icon"
}
const { Root } = createParts(copyButtonPrimitive, { root: "button" })
export function CopyButton(props: CopyButtonProps) {
  return (
    <Root
      text={props.text}
      resetAfter={props.resetAfter}
      disabled={props.disabled}
      onCopy={props.onCopy}
      aria-label={props["aria-label"] ?? props.label ?? "Copy"}
      title={props.size === "icon" ? (props["aria-label"] ?? props.label ?? "Copy") : undefined}
      data-variant={props.variant ?? "outline"}
      data-size={props.size ?? "md"}
    >
      {(state) => (
        <>
          <span data-sd-copy-icons="" aria-hidden="true">
            <svg
              data-sd-copy-icon="idle"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="8" y="8" width="12" height="12" rx="2" />
              <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
            </svg>
            <svg
              data-sd-copy-icon="copied"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m5 12 4 4L19 6" />
            </svg>
            <svg
              data-sd-copy-icon="error"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            >
              <path d="m7 7 10 10M17 7 7 17" />
            </svg>
          </span>
          <span data-sd-copy-labels="" aria-hidden="true">
            <span data-sd-copy-label="idle">{props.label ?? "Copy"}</span>
            <span data-sd-copy-label="copied">{props.copiedLabel ?? "Copied"}</span>
            <span data-sd-copy-label="error">Try again</span>
          </span>
          <span data-sd-copy-announcement="" aria-live="polite">
            {state.value === "copied"
              ? (props.copiedLabel ?? "Copied")
              : state.value === "error"
                ? "Could not copy. Try again."
                : ""}
          </span>
        </>
      )}
    </Root>
  )
}
