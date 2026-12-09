import { createParts } from "@ui-sdk/solid/primitive"
import { Dynamic } from "@solidjs/web"
import type { JSX } from "@solidjs/web"
import { shineTextPrimitive, type ShineTextOptions } from "@/lib/sodium-shine-text"
import "./shine-text.css"

export type ShineTextProps = ShineTextOptions & {
  children: string
  as?: "span" | "h1" | "h2" | "p"
  label?: string
  style?: JSX.CSSProperties
}
const { Root } = createParts(shineTextPrimitive, { root: "span" })
export function ShineText(props: ShineTextProps) {
  return (
    <Dynamic component={props.as ?? "span"} data-sd-shine-tag="">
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
    </Dynamic>
  )
}
