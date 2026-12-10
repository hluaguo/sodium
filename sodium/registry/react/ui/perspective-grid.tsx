"use client"
import { createParts } from "@ui-sdk/react/primitive"
import type { CSSProperties, ReactNode } from "react"
import { perspectiveGridPrimitive, type PerspectiveGridOptions } from "@/lib/sodium-perspective-grid"
import "./perspective-grid.css"

export type PerspectiveGridProps = PerspectiveGridOptions & {
  children?: ReactNode
  label?: string
  style?: CSSProperties & { [key: `--${string}`]: string | number | undefined }
}
const { Root } = createParts(perspectiveGridPrimitive, { root: "div" })
export function PerspectiveGrid(props: PerspectiveGridProps) {
  return (
    <Root
      style={props.style}
      paused={props.paused}
      defaultPaused={props.defaultPaused}
      onPausedChange={props.onPausedChange}
      aria-label={props.label ?? "Perspective grid"}
    >
      <div data-sd-perspective-field="" aria-hidden="true">
        <div data-sd-perspective-plane="">
          <div data-sd-perspective-lines="" />
        </div>
      </div>
      {props.children}
    </Root>
  )
}
