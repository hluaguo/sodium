"use client"
import { useId, type ReactNode, type CSSProperties } from "react"
import { createParts } from "@ui-sdk/react/primitive"
import { typeRingPrimitive, type TypeRingOptions } from "@/lib/sodium-type-ring"
import { buttonAttrs } from "./button"
import "./type-ring.css"

export type TypeRingProps = TypeRingOptions & {
  /** A short phrase, repeated around the entire ring. */
  text: string
  repeat?: number
  direction?: "clockwise" | "counterclockwise"
  center: () => ReactNode
  label: string
  style?: CSSProperties & { [key: `--${string}`]: string | number | undefined }
}
const { Root, Playback } = createParts(typeRingPrimitive, { root: "div", playback: "button" })

export function TypeRing(props: TypeRingProps) {
  const id = useId()
  return (
    <Root
      aria-label={props.label}
      paused={props.paused}
      defaultPaused={props.defaultPaused}
      onPausedChange={props.onPausedChange}
      data-direction={props.direction ?? "clockwise"}
      style={props.style}
    >
      {(state) => (
        <>
          <div data-sd-type-ring-stage="">
            <span data-sd-type-ring-readable="">{props.text}</span>
            <svg data-slot="type-ring-track" viewBox="0 0 240 240" aria-hidden="true">
              <defs>
                <path id={id} d="M120 28a92 92 0 1 1 0 184a92 92 0 1 1 0-184" />
              </defs>
              <text textLength={568} lengthAdjust="spacing">
                <textPath href={"#" + id}>
                  {(props.text + " · ").repeat(Math.max(1, Math.min(8, Math.floor(props.repeat ?? 2))))}
                </textPath>
              </text>
            </svg>
            <div data-sd-type-ring-center="">{props.center()}</div>
          </div>
          <Playback {...buttonAttrs("outline", "sm")}>{state.paused ? "Play type ring" : "Pause type ring"}</Playback>
        </>
      )}
    </Root>
  )
}
