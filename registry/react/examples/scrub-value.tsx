"use client"

import { useState } from "react"
import { ScrubValue } from "@/components/ui/scrub-value"

export function Example() {
  const [tracking, setTracking] = useState<number | null>(0)
  const [radius, setRadius] = useState<number | null>(12)
  const [scale, setScale] = useState<number | null>(100)
  return <div style={{ width: "min(100%, 24rem)", display: "grid", gap: "1rem" }}>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "0.5rem" }}>
      <ScrubValue label="Tracking" value={tracking} onValueChange={setTracking} min={-4} max={12} step={1} unit="px" />
      <ScrubValue label="Radius" value={radius} onValueChange={setRadius} min={0} max={24} step={1} unit="px" />
      <ScrubValue label="Scale" value={scale} onValueChange={setScale} min={50} max={150} step={5} unit="%" />
    </div>
    <div style={{ display: "grid", placeItems: "center", minHeight: "6rem", background: "var(--sd-muted)", borderRadius: `${radius ?? 0}px`, overflow: "hidden" }}>
      <span style={{ fontSize: "1.25rem", fontWeight: "600", letterSpacing: `${tracking ?? 0}px`, scale: (scale ?? 100) / 100 }}>Typography</span>
    </div>
  </div>
}
