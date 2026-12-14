"use client"
import { createParts } from "@ui-sdk/react/primitive"
import type { CSSProperties } from "react"
import "./slide-to-confirm.css"
import { slideToConfirmPrimitive, type SlideControlOptions } from "@/lib/sodium-slide-to-confirm"

export type SlideToConfirmProps = SlideControlOptions & { label?: string; confirmedLabel?: string }
const { Root } = createParts(slideToConfirmPrimitive, { root: "div" })
export function SlideToConfirm(props: SlideToConfirmProps) {
  return (
    <Root
      disabled={props.disabled}
      threshold={props.threshold}
      resetKey={props.resetKey}
      onConfirm={props.onConfirm}
      onReset={props.onReset}
      aria-label={props.label ?? "Slide to confirm"}
    >
      {(state) => (
        <>
          <span
            data-sd-slide-fill=""
            aria-hidden="true"
            style={{ "--sd-slide-progress": String(state.value / 100) } as CSSProperties}
          />
          <span
            data-sd-slide-label=""
            data-sliding={!state.confirmed && state.value > 0 ? "" : undefined}
            aria-hidden="true"
          >
            {state.confirmed ? (props.confirmedLabel ?? "Confirmed") : (props.label ?? "Slide to confirm")}
          </span>
          <span
            data-sd-slide-travel=""
            aria-hidden="true"
            style={{ "--sd-slide-progress": String(state.value / 100) } as CSSProperties}
          >
            <span data-sd-slide-thumb="">
              {!state.confirmed && state.value > 0 ? (
                <span data-sd-slide-percentage="">{state.value}%</span>
              ) : (
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d={state.confirmed ? "m5 12 4 4L19 6" : "M5 12h14m-6-6 6 6-6 6"} />
                </svg>
              )}
            </span>
          </span>
        </>
      )}
    </Root>
  )
}
