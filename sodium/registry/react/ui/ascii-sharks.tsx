"use client"
import { createParts } from "@ui-sdk/react/primitive"
import type { CSSProperties, ReactNode } from "react"
import { asciiSharksPrimitive, type AsciiSharksOptions } from "@/lib/sodium-ascii-sharks"
import { buttonAttrs } from "./button"
import "./ascii-sharks.css"

export type AsciiSharksProps = AsciiSharksOptions & {
  label?: string
  children?: ReactNode
  style?: CSSProperties
}
const { Root, Canvas, Playback } = createParts(asciiSharksPrimitive, {
  root: "div",
  canvas: "canvas",
  playback: "button",
})

export function AsciiSharks(props: AsciiSharksProps) {
  return (
    <Root
      aria-label={props.label ?? "Shark lagoon"}
      count={props.count}
      speed={props.speed}
      cellSize={props.cellSize}
      species={props.species}
      style={props.style}
      paused={props.paused}
      defaultPaused={props.defaultPaused}
      onPausedChange={props.onPausedChange}
    >
      {(state) => (
        <>
          <Canvas aria-hidden="true" />
          <div data-sd-shark-content="">{props.children}</div>
          <Playback
            {...buttonAttrs("outline", "icon")}
            type="button"
            aria-label={state.paused ? "Play sharks" : "Pause sharks"}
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
