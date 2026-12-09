"use client"
import type { CSSProperties } from "react"
import { FlickerGrid } from "@/components/ui/flicker-grid"

export function Example() {
  return (
    <div style={{ width: "min(36rem, calc(100vw - 5rem))", maxWidth: "100%" }}>
      <FlickerGrid
        text="SIGNAL"
        label="Signal banner"
        style={
          {
            "--sd-flicker-grid-field-strength": "0.65",
            "--sd-flicker-grid-word-strength": "0.85",
            "--sd-flicker-grid-ripple-strength": "0.45",
            "--sd-flicker-grid-trail-strength": "0.35",
          } as CSSProperties
        }
      />
    </div>
  )
}
