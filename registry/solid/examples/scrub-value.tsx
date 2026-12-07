import { createSignal } from "solid-js"
import { ScrubValue } from "@/components/ui/scrub-value"

export function Example() {
  const [tracking, setTracking] = createSignal<number | null>(0)
  const [radius, setRadius] = createSignal<number | null>(12)
  const [scale, setScale] = createSignal<number | null>(100)
  return <div style={{ width: "min(100%, 24rem)", display: "grid", gap: "1rem" }}>
    <div style={{ display: "grid", "grid-template-columns": "repeat(3, minmax(0, 1fr))", gap: "0.5rem" }}>
      <ScrubValue label="Tracking" value={tracking()} onValueChange={setTracking} min={-4} max={12} step={1} unit="px" />
      <ScrubValue label="Radius" value={radius()} onValueChange={setRadius} min={0} max={24} step={1} unit="px" />
      <ScrubValue label="Scale" value={scale()} onValueChange={setScale} min={50} max={150} step={5} unit="%" />
    </div>
    <div style={{ display: "grid", "place-items": "center", "min-height": "6rem", background: "var(--sd-muted)", "border-radius": `${radius() ?? 0}px`, overflow: "hidden" }}>
      <span style={{ "font-size": "1.25rem", "font-weight": "600", "letter-spacing": `${tracking() ?? 0}px`, scale: (scale() ?? 100) / 100 }}>Typography</span>
    </div>
  </div>
}
