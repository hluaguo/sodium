import { createParts } from "@ui-sdk/solid/primitive"
import type { JSX } from "@solidjs/web"
import { perspectiveGridPrimitive, type PerspectiveGridOptions } from "@/lib/sodium-perspective-grid"
import "./perspective-grid.css"

export type PerspectiveGridProps = PerspectiveGridOptions & {
  children?: JSX.Element
  label?: string
  style?: JSX.CSSProperties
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
