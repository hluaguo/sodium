"use client"
import type { CSSProperties } from "react"
import { SplitFlap } from "@/components/ui/split-flap"

export function Example() {
  return (
    <div style={{ width: "min(36rem, calc(100vw - 5rem))", maxWidth: "100%" }}>
      <SplitFlap
        style={
          {
            "--sd-split-flap-tile-contrast": "73%",
            "--sd-split-flap-shade-strength": "0.3",
            "--sd-split-flap-flip-duration": "var(--sd-duration-fast)",
            "--sd-split-flap-stagger": "15ms",
          } as CSSProperties
        }
        label="Deploy status"
        controlLabel="status"
        messages={["BUILDING", "CHECKING", "LIVE"]}
        columns={12}
      />
    </div>
  )
}
