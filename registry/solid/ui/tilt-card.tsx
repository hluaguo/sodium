import type { JSX } from "@solidjs/web"
import { createSignal } from "solid-js"
import { Button } from "./button"
import { inspectionAngles } from "@/lib/sodium-tilt-card"
import "./tilt-card.css"

export type TiltCardProps = { label?: string; artwork: () => JSX.Element }
export function TiltCard(props: TiltCardProps) {
  const [angle, setAngle] = createSignal({ x: 0, y: 0 })
  const inspect = (e: PointerEvent) => setAngle(inspectionAngles(e.clientX, e.clientY, (e.currentTarget as HTMLElement).getBoundingClientRect()))
  const reset = () => setAngle({ x: 0, y: 0 })
  return (
    <section data-slot="tilt-card" aria-label={props.label ?? "Surface inspection"}>
      <header data-tilt-header=""><strong>{props.label ?? "Surface inspection"}</strong><span data-tilt-readout="" aria-live="polite">{angle().x}° / {angle().y}°</span></header>
      <div data-tilt-stage="" onPointerMove={inspect} onPointerLeave={reset} style={{ "--tilt-x": angle().x + "deg", "--tilt-y": angle().y + "deg", "--tilt-glare": Math.abs(angle().y) / 20 }}>
        <div data-tilt-plane="" aria-hidden="true">
          <div data-tilt-grid=""><svg viewBox="0 0 240 160" fill="none" stroke-width="1.5" stroke="currentColor"><path d="M24 40V24h16m160 0h16v16M24 120v16h16m160 0h16v-16M120 24v112M24 80h192"/></svg></div>
          <div data-tilt-art="">{props.artwork()}</div>
          <div data-tilt-glare="" />
          <span data-tilt-caption="">PLANE / 01</span>
        </div>
      </div>
      <div data-tilt-controls=""><Button variant="outline" size="sm" onClick={() => setAngle({ x: -12, y: -16 })}>Inspect left</Button><Button variant="outline" size="sm" onClick={() => setAngle({ x: 12, y: 16 })}>Inspect right</Button><Button variant="ghost" size="sm" onClick={reset}>Reset angle</Button></div>
    </section>
  )
}
