"use client"
import type { ReactNode, CSSProperties } from "react"
import { createParts } from "@ui-sdk/react/primitive"
import { flickerGridPrimitive, type FlickerGridOptions } from "@/lib/sodium-flicker-grid"
import { buttonAttrs } from "./button"
import "./flicker-grid.css"

export type FlickerGridProps = FlickerGridOptions & {
  style?: CSSProperties
  children?: ReactNode
  label?: string
  showControls?: boolean
  /** Noun used by the playback and pulse buttons (default: grid). */
  controlLabel?: string
}
const { Root, Canvas, PulseButton, Playback } = createParts(flickerGridPrimitive, {
  root: "div",
  canvas: "canvas",
  pulseButton: "button",
  playback: "button",
})
export function FlickerGrid(props: FlickerGridProps) {
  return (
    <Root
      style={props.style}
      text={props.text}
      mask={props.mask}
      cellSize={props.cellSize}
      gap={props.gap}
      interactive={props.interactive}
      trail={props.trail}
      paused={props.paused}
      defaultPaused={props.defaultPaused}
      onPausedChange={props.onPausedChange}
      aria-label={props.label ?? "Flicker grid"}
    >
      {(state) => (
        <>
          <Canvas aria-hidden="true" />
          {props.text && <span data-sd-flicker-text="">{props.text}</span>}
          <div data-sd-flicker-content="">{props.children}</div>
          {(props.showControls || props.interactive) && (
            <div data-sd-flicker-controls="">
              {props.showControls && (
                <Playback {...buttonAttrs("outline", "sm")}>
                  {state.paused ? "Play" : "Pause"} {props.controlLabel ?? "grid"}
                </Playback>
              )}
              {props.interactive && (
                <PulseButton {...buttonAttrs("outline", "sm")}>Pulse {props.controlLabel ?? "grid"}</PulseButton>
              )}
            </div>
          )}
        </>
      )}
    </Root>
  )
}
