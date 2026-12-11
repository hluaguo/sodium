"use client"
import type { CSSProperties } from "react"
import { SplitFlap } from "@/components/ui/split-flap"

export function Example() {
  return (
    <div style={{ display: "grid", gap: "12px", width: "min(100%, calc(100vw - 5rem))", maxWidth: "36rem" }}>
      <strong>Departures</strong>
      <SplitFlap
        columns={12}
        style={{ "--sd-split-flap-stagger": "14ms" } as CSSProperties}
        label="Departures board"
        messages={["GATE 12\nBOARDING", "BUILD 4821\nPASSED", "DEPLOY\nON TIME"]}
      />
    </div>
  )
}
