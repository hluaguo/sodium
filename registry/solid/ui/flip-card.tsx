import type { JSX } from "@solidjs/web"
import { createSignal } from "solid-js"
import { Button } from "./button"
import "./flip-card.css"

export type FlipCardProps = { label?: string; front: () => JSX.Element; back: () => JSX.Element }
export function FlipCard(props: FlipCardProps) {
  const [axis, setAxis] = createSignal<"horizontal" | "vertical">("horizontal")
  const [turnAxis, setTurnAxis] = createSignal<"horizontal" | "vertical">("horizontal")
  const [flipped, setFlipped] = createSignal(false)
  const flip = () => {
    if (!flipped()) setTurnAxis(axis())
    setFlipped((v) => !v)
  }
  return (
    <section
      data-slot="flip-card"
      aria-label={props.label ?? "Double-sided plate"}
      data-axis={axis()}
      data-turn-axis={turnAxis()}
      data-flipped={flipped() ? "" : undefined}
    >
      <header data-flip-header="">
        <strong>{props.label ?? "Double-sided plate"}</strong>
        <span data-flip-side="" aria-live="polite">
          {flipped() ? "02 / Back" : "01 / Front"}
        </span>
      </header>
      <div data-flip-stage="">
        <div data-flip-plane="">
          <div data-flip-front="" aria-hidden={flipped() ? "true" : undefined} inert={flipped()}>
            {props.front()}
          </div>
          <div data-flip-back="" aria-hidden={flipped() ? undefined : "true"} inert={!flipped()}>
            {props.back()}
          </div>
        </div>
      </div>
      <div data-flip-controls="">
        <div data-flip-modes="" role="group" aria-label="Flip axis">
          <Button
            size="sm"
            variant={axis() === "horizontal" ? "primary" : "outline"}
            aria-pressed={axis() === "horizontal" ? "true" : "false"}
            onClick={() => setAxis("horizontal")}
          >
            Horizontal
          </Button>
          <Button
            size="sm"
            variant={axis() === "vertical" ? "primary" : "outline"}
            aria-pressed={axis() === "vertical" ? "true" : "false"}
            onClick={() => setAxis("vertical")}
          >
            Vertical
          </Button>
        </div>
        <Button size="sm" variant="primary" onClick={flip}>
          Flip plate
        </Button>
      </div>
    </section>
  )
}
