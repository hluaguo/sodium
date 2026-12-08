import { createSignal } from "solid-js"
import { NumberInput, NumberInputControl, NumberInputGroup, NumberInputScrubArea } from "@/components/ui/number-input"

function Example() {
  const [radius, setRadius] = createSignal<number | null>(12)
  const [tracking, setTracking] = createSignal<number | null>(0)
  const [scale, setScale] = createSignal<number | null>(1)

  return (
    <div style={{ display: "grid", gap: "1rem", width: "min(100%, 24rem)" }}>
      <div style={{ display: "grid", "grid-template-columns": "repeat(3, minmax(0, 1fr))", gap: "0.5rem" }}>
        <NumberInput value={radius()} onValueChange={(value) => setRadius(value)} min={0} max={24}>
          <NumberInputScrubArea>Radius</NumberInputScrubArea>
          <NumberInputGroup style={{ "grid-template-columns": "minmax(0, 1fr)" }}>
            <NumberInputControl aria-label="Radius" />
          </NumberInputGroup>
        </NumberInput>
        <NumberInput value={tracking()} onValueChange={(value) => setTracking(value)} min={-4} max={12}>
          <NumberInputScrubArea>Tracking</NumberInputScrubArea>
          <NumberInputGroup style={{ "grid-template-columns": "minmax(0, 1fr)" }}>
            <NumberInputControl aria-label="Tracking" />
          </NumberInputGroup>
        </NumberInput>
        <NumberInput
          value={scale()}
          onValueChange={(value) => setScale(value)}
          min={0.5}
          max={1.5}
          step={0.05}
          format={{ style: "percent" }}
        >
          <NumberInputScrubArea>Scale</NumberInputScrubArea>
          <NumberInputGroup style={{ "grid-template-columns": "minmax(0, 1fr)" }}>
            <NumberInputControl aria-label="Scale" />
          </NumberInputGroup>
        </NumberInput>
      </div>
      <div
        style={{
          display: "grid",
          "place-items": "center",
          "min-height": "6rem",
          overflow: "hidden",
          "border-radius": `${radius() ?? 0}px`,
          background: "var(--sd-muted)",
        }}
      >
        <span
          style={{
            "font-size": "1.25rem",
            "font-weight": "600",
            "letter-spacing": `${tracking() ?? 0}px`,
            scale: String(scale() ?? 1),
          }}
        >
          Typography
        </span>
      </div>
    </div>
  )
}

export { Example }
