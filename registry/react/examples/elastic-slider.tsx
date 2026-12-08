"use client"

import { useState } from "react"
import { ElasticSlider } from "@/components/ui/elastic-slider"
import { Button } from "@/components/ui/button"

export function Example(props: { ticks?: number } = {}) {
  const [quality, setQuality] = useState(70)
  return (
    <div style={{ width: "min(100%, 20rem)", display: "grid", gap: "1rem" }}>
      <ElasticSlider
        label="Export quality"
        min={0}
        max={100}
        step={1}
        value={quality}
        onValueChange={setQuality}
        unit="%"
        ticks={props.ticks}
      />
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
        <Button size="sm" variant="outline" onClick={() => setQuality(40)}>
          Draft
        </Button>
        <Button size="sm" variant="outline" onClick={() => setQuality(70)}>
          Standard
        </Button>
        <Button size="sm" variant="outline" onClick={() => setQuality(100)}>
          Maximum
        </Button>
      </div>
    </div>
  )
}
