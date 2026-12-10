"use client"
import type { CSSProperties } from "react"
import { createParts } from "@ui-sdk/react/primitive"
import { slatIndices, slatRevealPrimitive, type SlatRevealOptions } from "@/lib/sodium-slat-reveal"
import { buttonAttrs } from "./button"
import "./slat-reveal.css"

export type SlatRevealImage = { src: string; alt: string }
export type SlatRevealProps = SlatRevealOptions & {
  front: SlatRevealImage
  back: SlatRevealImage
  slats?: number
  label?: string
  controlLabel?: string
  showControls?: boolean
  style?: CSSProperties & { [key: `--${string}`]: string | number | undefined }
}

const { Root, Toggle } = createParts(slatRevealPrimitive, { root: "div", toggle: "button" })

export function SlatReveal(props: SlatRevealProps) {
  const indices = slatIndices(props.slats)
  return (
    <Root
      style={props.style}
      revealed={props.revealed}
      defaultRevealed={props.defaultRevealed}
      onRevealedChange={props.onRevealedChange}
      aria-label={props.label ?? "Slat reveal"}
    >
      {(state) => (
        <>
          <div data-slot="slat-reveal-stage" role="img" aria-label={state.revealed ? props.back.alt : props.front.alt}>
            <img data-slot="slat-reveal-base" src={props.front.src} alt="" />
            <div
              data-slot="slat-reveal-layer"
              aria-hidden="true"
              style={{ "--_count": indices.length } as CSSProperties}
            >
              {indices.map((index) => (
                <div key={index} data-slot="slat-reveal-slat" style={{ "--_index": index } as CSSProperties}>
                  <img src={props.back.src} alt="" />
                </div>
              ))}
            </div>
          </div>
          {props.showControls !== false && (
            <div data-slot="slat-reveal-toolbar">
              <span aria-live="polite">{state.revealed ? props.back.alt : props.front.alt}</span>
              <Toggle {...buttonAttrs("outline", "sm")} aria-pressed={state.revealed ? "true" : "false"}>
                {props.controlLabel ?? "Swap image"}
              </Toggle>
            </div>
          )}
        </>
      )}
    </Root>
  )
}
