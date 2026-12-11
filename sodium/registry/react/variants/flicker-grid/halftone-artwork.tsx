"use client"
import type { CSSProperties } from "react"
import { FlickerGrid } from "@/components/ui/flicker-grid"

// A twisted ring sampled as light, not a texture bitmap.
function fold(x: number, y: number) {
  const u = x * 0.94 + y * 0.34
  const v = (-x * 0.34 + y * 0.94) * 1.25
  const angle = Math.atan2(v, u)
  const radius = Math.hypot(u, v)
  const center = 0.58 + 0.08 * Math.sin(3 * angle + 0.7)
  const thickness = 0.2 + 0.045 * Math.cos(2 * angle - 1)
  const distance = (radius - center) / thickness
  if (Math.abs(distance) >= 1) return 0
  const crossSection = Math.sqrt(1 - distance * distance)
  const light = 0.5 + 0.5 * Math.sin(2 * angle + 1.8 * distance + 0.2)
  return 0.18 + 0.82 * crossSection * (0.25 + 0.75 * light)
}

export function Example() {
  return (
    <div style={{ width: "min(100%, 34rem)" }}>
      <FlickerGrid
        label="Folded halftone"
        controlLabel="halftone"
        mask={fold}
        interactive
        showControls
        style={
          {
            minHeight: "20rem",
            "--sd-flicker-grid-field-strength": "0.3",
            "--sd-flicker-grid-artwork-strength": "1.2",
            "--sd-flicker-grid-ripple-width": "5",
          } as CSSProperties
        }
      />
    </div>
  )
}
