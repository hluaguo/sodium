"use client"
import { useState, type ReactNode, type CSSProperties, type PointerEvent } from "react"
import { Button } from "./button"
import { inspectionAngles, tiltAngleLimit } from "@/lib/sodium-tilt-card"
import "./tilt-card.css"

export type TiltCardProps = { label?: string; defaultAngle?: { x: number; y: number }; artwork: () => ReactNode }
export function TiltCard(props: TiltCardProps) {
  const [angle, setAngle] = useState(() => props.defaultAngle ?? { x: 0, y: 0 })
  const inspect = (e: PointerEvent<HTMLDivElement>) =>
    setAngle(
      inspectionAngles(
        e.clientX,
        e.clientY,
        (e.currentTarget as HTMLElement).getBoundingClientRect(),
        tiltAngleLimit(e.currentTarget as HTMLElement),
      ),
    )
  const reset = () => setAngle({ x: 0, y: 0 })
  return (
    <section data-slot="tilt-card" aria-label={props.label ?? "Surface inspection"}>
      <header data-tilt-header="">
        <strong>{props.label ?? "Surface inspection"}</strong>
        <span data-tilt-readout="" aria-live="polite">
          {Math.round(angle.x)}° / {Math.round(angle.y)}°
        </span>
      </header>
      <div
        data-tilt-stage=""
        onPointerMove={inspect}
        onPointerLeave={() => setAngle(props.defaultAngle ?? { x: 0, y: 0 })}
        style={
          {
            "--tilt-x": angle.x + "deg",
            "--tilt-y": angle.y + "deg",
            "--tilt-depth": Math.abs(angle.y) / 20,
          } as CSSProperties
        }
      >
        <div data-tilt-plane="" aria-hidden="true">
          <div data-tilt-grid="">
            <svg viewBox="0 0 240 160" fill="none" strokeWidth="1.5" stroke="currentColor">
              <path d="M24 40V24h16m160 0h16v16M24 120v16h16m160 0h16v-16M120 24v12m0 88v12M24 80h12m168 0h12" />
            </svg>
          </div>
          <div data-tilt-art="">{props.artwork()}</div>
          <div data-tilt-outline="" />
          <span data-tilt-caption="">PLANE / 01</span>
        </div>
      </div>
      <div data-tilt-controls="">
        <div data-tilt-presets="" role="group" aria-label="Inspection angles">
          <Button variant="outline" size="sm" onClick={() => setAngle({ x: -12, y: -16 })}>
            Inspect left
          </Button>
          <Button variant="outline" size="sm" onClick={() => setAngle({ x: 12, y: 16 })}>
            Inspect right
          </Button>
        </div>
        <Button variant="ghost" size="sm" onClick={reset}>
          Reset angle
        </Button>
      </div>
    </section>
  )
}
