"use client"
import type { CSSProperties } from "react"
import { createParts } from "@ui-sdk/react/primitive"
import { splitFlapPrimitive, type SplitFlapOptions } from "@/lib/sodium-split-flap"
import { buttonAttrs } from "./button"
import "@/styles/sodium-flap-tile.css"
import "./split-flap.css"

export type SplitFlapProps = SplitFlapOptions & {
  style?: CSSProperties
  label?: string
  showControls?: boolean
  controlLabel?: string
}
const { Root, Board, Previous, Next, Playback } = createParts(splitFlapPrimitive, {
  root: "div",
  board: "div",
  previous: "button",
  next: "button",
  playback: "button",
})
export function SplitFlap(props: SplitFlapProps) {
  return (
    <Root
      style={props.style}
      messages={props.messages}
      columns={props.columns}
      rows={props.rows}
      value={props.value}
      defaultValue={props.defaultValue}
      onValueChange={props.onValueChange}
      autoplay={props.autoplay}
      aria-label={props.label ?? "Split flap"}
    >
      {(state) => (
        <>
          <Board aria-hidden="true" />
          <span data-sd-flap-readable="" aria-live="polite" aria-atomic="true">
            {state.message}
          </span>
          {props.showControls !== false && (
            <div data-sd-flap-controls="">
              <Previous {...buttonAttrs("outline", "sm")} aria-label={`Previous ${props.controlLabel ?? "message"}`}>
                Previous
              </Previous>
              <Next {...buttonAttrs("outline", "sm")} aria-label={`Next ${props.controlLabel ?? "message"}`}>
                Next
              </Next>
              <Playback
                {...buttonAttrs("outline", "sm")}
                aria-label={`${state.playing ? "Pause" : "Play"} ${props.controlLabel ?? "board"}`}
              >
                {state.playing ? "Pause" : "Autoplay"}
              </Playback>
            </div>
          )}
        </>
      )}
    </Root>
  )
}
