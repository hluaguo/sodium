"use client"
import { useState } from "react"
import { ProgressRing } from "@/components/ui/progress-ring"
import { Button } from "@/components/ui/button"

export function Example() {
  const [value, setValue] = useState(35)
  return (
    <div style={{ display: "grid", gap: "1rem", justifyItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
        <ProgressRing value={value} size="lg" label="Release progress" />
        <ProgressRing value={100} tone="success" label="Tests complete" />
        <ProgressRing indeterminate size="sm" label="Connecting" />
      </div>
      <Button
        variant="outline"
        size="sm"
        disabled={value === 100}
        onClick={() => setValue((v) => Math.min(100, v + 15))}
      >
        +15%
      </Button>
    </div>
  )
}
