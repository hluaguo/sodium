"use client"
import type { ReactNode, CSSProperties } from "react"
import { createParts } from "@ui-sdk/react/primitive"
import { textHighlightPrimitive, type TextHighlightOptions } from "@/lib/sodium-text-highlight"
import "./text-highlight.css"

export type { HighlightVariant, HighlightTone } from "@/lib/sodium-text-highlight"
export type TextHighlightProps = TextHighlightOptions & {
  style?: CSSProperties
  as?: "mark" | "span"
  children?: ReactNode
}
const { Root } = createParts(textHighlightPrimitive, { root: "mark" })
export function TextHighlight(props: TextHighlightProps) {
  return (
    <Root
      style={props.style}
      render={(part) => (props.as === "span" ? <span {...part} /> : <mark {...part} />)}
      data-variant={props.variant ?? "highlight"}
      data-tone={props.tone ?? "neutral"}
      variant={props.variant}
      tone={props.tone}
      trigger={props.trigger}
      active={props.active}
      defaultActive={props.defaultActive}
      onActiveChange={props.onActiveChange}
    >
      <span data-sd-highlight-text="">{props.children}</span>
      <span data-sd-highlight-art="" aria-hidden="true" />
    </Root>
  )
}
