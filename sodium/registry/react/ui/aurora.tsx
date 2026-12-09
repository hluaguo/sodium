"use client"
import { createParts } from "@ui-sdk/react/primitive"
import type { ReactNode, CSSProperties } from "react"
import { auroraPrimitive, type AuroraOptions } from "@/lib/sodium-aurora"
import "./aurora.css"

export type AuroraProps = AuroraOptions & {
  children?: ReactNode
  label?: string
  style?: CSSProperties & { [key: `--${string}`]: string | number | undefined }
}
const { Root } = createParts(auroraPrimitive, { root: "div" })
export function Aurora(props: AuroraProps) {
  return (
    <Root
      style={props.style}
      edge={props.edge}
      intensity={props.intensity}
      paused={props.paused}
      defaultPaused={props.defaultPaused}
      onPausedChange={props.onPausedChange}
      aria-label={props.label ?? "Aurora"}
    >
      <div data-sd-aurora-field="" aria-hidden="true">
        <div data-sd-aurora-layer="" />
        <div data-sd-aurora-layer="" />
      </div>
      {props.children}
    </Root>
  )
}
