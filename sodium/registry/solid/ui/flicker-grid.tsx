import type { JSX } from "@solidjs/web"
import { Show } from "solid-js"
import { createParts } from "@ui-sdk/solid/primitive"
import { flickerGridPrimitive, type FlickerGridOptions } from "@/lib/sodium-flicker-grid"
import { buttonAttrs } from "./button"
import "./flicker-grid.css"

export type FlickerGridProps = FlickerGridOptions & {
  style?: JSX.CSSProperties
  children?: JSX.Element
  label?: string
  showControls?: boolean
  /** Noun used by the playback and pulse buttons (default: grid). */
  controlLabel?: string
}
const { Root, Canvas, PulseButton, Playback } = createParts(flickerGridPrimitive, {
  root: "div",
  canvas: "canvas",
  pulseButton: "button",
  playback: "button",
})
export function FlickerGrid(props: FlickerGridProps) {
  return (
    <Root
      style={props.style}
      text={props.text}
      mask={props.mask}
      cellSize={props.cellSize}
      gap={props.gap}
      interactive={props.interactive}
      trail={props.trail}
      paused={props.paused}
      defaultPaused={props.defaultPaused}
      onPausedChange={props.onPausedChange}
      aria-label={props.label ?? "Flicker grid"}
    >
      {(state) => (
        <>
          <Canvas aria-hidden="true" />
          <Show when={props.text}>
            <span data-sd-flicker-text="">{props.text}</span>
          </Show>
          <div data-sd-flicker-content="">{props.children}</div>
          <Show when={props.showControls || props.interactive}>
            <div data-sd-flicker-controls="">
              <Show when={props.showControls}>
                <Playback {...buttonAttrs("outline", "sm")}>
                  {state.paused ? "Play" : "Pause"} {props.controlLabel ?? "grid"}
                </Playback>
              </Show>
              <Show when={props.interactive}>
                <PulseButton {...buttonAttrs("outline", "sm")}>Pulse {props.controlLabel ?? "grid"}</PulseButton>
              </Show>
            </div>
          </Show>
        </>
      )}
    </Root>
  )
}
