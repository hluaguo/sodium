"use client"
import type { CSSProperties } from "react"
import { FlickerGrid } from "@/components/ui/flicker-grid"
import { Button } from "@/components/ui/button"

export function Example() {
  return (
    <div style={{ width: "min(36rem, calc(100vw - 5rem))", maxWidth: "100%" }}>
      <FlickerGrid
        style={
          {
            "--sd-flicker-grid-field-strength": "0.65",
            "--sd-flicker-grid-flicker-rate": "var(--sd-duration-slow)",
            "--sd-flicker-grid-ripple-strength": "0.45",
            "--sd-flicker-grid-trail-strength": "0.35",
          } as CSSProperties
        }
        label="Empty workspace"
      >
        <div
          style={{
            display: "grid",
            gap: "12px",
            justifyItems: "start",
            background: "var(--sd-bg)",
            padding: "16px",
            borderRadius: "12px",
            width: "fit-content",
          }}
        >
          <strong>No projects yet</strong>
          <Button>Create project</Button>
        </div>
      </FlickerGrid>
    </div>
  )
}
