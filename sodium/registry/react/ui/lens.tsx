"use client"
import { createParts } from "@ui-sdk/react/primitive"
import type { CSSProperties } from "react"
import { lensPrimitive, type LensOptions, type LensPosition } from "@/lib/sodium-lens"
import "./lens.css"

export type { LensPosition }
export type LensProps = LensOptions & {
  src: string
  alt: string
  size?: number
  label?: string
  shape?: "circle" | "square"
  style?: CSSProperties & { [key: `--${string}`]: string | number | undefined }
}
const { Root } = createParts(lensPrimitive, { root: "div" })

export function Lens(props: LensProps) {
  return (
    <Root
      zoom={props.zoom}
      defaultZoom={props.defaultZoom}
      onZoomChange={props.onZoomChange}
      position={props.position}
      defaultPosition={props.defaultPosition}
      onPositionChange={props.onPositionChange}
      keyboardOnly={props.keyboardOnly}
      revealOnZoom={props.revealOnZoom}
      defaultVisible={props.defaultVisible}
      style={props.style}
      aria-label={props.label ?? "Image magnifier"}
      data-shape={props.shape ?? "circle"}
    >
      {(state) => (
        <>
          <img src={props.src} alt={props.alt} data-sd-lens-image="" draggable="false" />
          <div
            data-sd-lens-window=""
            aria-hidden="true"
            style={
              {
                "--_size": Math.max(32, Math.round((props.size ?? 160) / 4) * 4) + "px",
                "--_x": state.position.x,
                "--_y": state.position.y,
                "--_zoom": state.zoom,
              } as CSSProperties
            }
          >
            <div data-sd-lens-glass="">
              <div data-sd-lens-position="">
                <img src={props.src} alt="" draggable="false" />
              </div>
            </div>
          </div>
        </>
      )}
    </Root>
  )
}
