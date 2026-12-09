"use client"
import { createParts } from "@ui-sdk/react/primitive"
import type { CSSProperties } from "react"
import { shineTextPrimitive, type ShineTextOptions } from "@/lib/sodium-shine-text"
import "./shine-text.css"

export type ShineTextProps = ShineTextOptions & {
  children: string
  as?: "span" | "h1" | "h2" | "p"
  label?: string
  style?: CSSProperties & { [key: `--${string}`]: string | number | undefined }
}
const { Root } = createParts(shineTextPrimitive, { root: "span" })
export function ShineText(props: ShineTextProps) {
  const Tag = props.as ?? "span"
  return (
    <Tag data-sd-shine-tag="">
      <Root
        style={props.style}
        mode={props.mode}
        trigger={props.trigger}
        active={props.active}
        replayKey={props.replayKey}
        aria-label={props.label ?? props.children}
      >
        {props.children}
        <span data-sd-shine-clip="" aria-hidden="true">
          <span data-sd-shine-band="">
            <span data-slot="shine-text-layer" data-sd-shine-layer="">
              {props.children}
            </span>
          </span>
        </span>
      </Root>
    </Tag>
  )
}
