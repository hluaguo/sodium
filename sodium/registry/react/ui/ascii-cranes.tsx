"use client"
import { createParts } from "@ui-sdk/react/primitive"
import type { CSSProperties, ReactNode } from "react"
import { asciiCranesPrimitive, type AsciiCranesOptions } from "@/lib/sodium-ascii-cranes"
import { buttonAttrs } from "./button"
import "./ascii-cranes.css"

export type AsciiCranesProps = AsciiCranesOptions & {
  label?: string
  children?: ReactNode
  style?: CSSProperties
}
const { Root, Canvas, Playback } = createParts(asciiCranesPrimitive, {
  root: "div",
  canvas: "canvas",
  playback: "button",
})

export function AsciiCranes(props: AsciiCranesProps) {
  return (
    <Root
      aria-label={props.label ?? "Paper cranes"}
      count={props.count}
      speed={props.speed}
      cellSize={props.cellSize}
      direction={props.direction}
      style={props.style}
      paused={props.paused}
      defaultPaused={props.defaultPaused}
      onPausedChange={props.onPausedChange}
    >
      {(state) => (
        <>
          <Canvas aria-hidden="true" />
          <div data-sd-crane-content="">{props.children}</div>
          <Playback
            {...buttonAttrs("outline", "icon")}
            type="button"
            aria-label={state.paused ? "Play cranes" : "Pause cranes"}
          >
            <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d={state.paused ? "M4 2.5 13 8l-9 5.5Z" : "M4 3h2.5v10H4zM9.5 3H12v10H9.5z"} />
            </svg>
          </Playback>
        </>
      )}
    </Root>
  )
}
