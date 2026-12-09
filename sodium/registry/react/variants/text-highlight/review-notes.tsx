"use client"
import { useState } from "react"
import type { CSSProperties } from "react"
import { TextHighlight } from "@/components/ui/text-highlight"
import { Button } from "@/components/ui/button"

export function Example() {
  const [active, setActive] = useState(false)
  return (
    <div style={{ display: "grid", gap: "12px", maxWidth: "24rem" }}>
      <p>
        Confirm{" "}
        <TextHighlight
          style={
            {
              "--sd-text-highlight-fill-strength": "0.22",
              "--sd-text-highlight-stroke-width": "1.5px",
              "--sd-text-highlight-draw-duration": "var(--sd-duration-slow)",
            } as CSSProperties
          }
          trigger="manual"
          active={active}
          tone="success"
        >
          approved sections
        </TextHighlight>{" "}
        and revise{" "}
        <TextHighlight
          style={
            {
              "--sd-text-highlight-fill-strength": "0.22",
              "--sd-text-highlight-stroke-width": "1.5px",
              "--sd-text-highlight-draw-duration": "var(--sd-duration-slow)",
            } as CSSProperties
          }
          trigger="manual"
          active={active}
          tone="warning"
        >
          unverified claims
        </TextHighlight>{" "}
        before publishing.
      </p>
      <Button variant="outline" aria-pressed={active} onClick={() => setActive(!active)}>
        Show reviewer marks
      </Button>
    </div>
  )
}
