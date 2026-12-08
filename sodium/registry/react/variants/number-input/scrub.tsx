import { useState } from "react"
import { NumberInput, NumberInputControl, NumberInputGroup, NumberInputScrubArea } from "@/components/ui/number-input"

function Example() {
  const [radius, setRadius] = useState<number | null>(12)
  const [tracking, setTracking] = useState<number | null>(0)
  const [scale, setScale] = useState<number | null>(1)

  return (
    <div style={{ display: "grid", gap: "1rem", width: "min(100%, 24rem)" }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "0.5rem" }}>
        <NumberInput value={radius} onValueChange={(value) => setRadius(value)} min={0} max={24}>
          <NumberInputScrubArea>Radius</NumberInputScrubArea>
          <NumberInputGroup style={{ gridTemplateColumns: "minmax(0, 1fr)" }}>
            <NumberInputControl aria-label="Radius" />
          </NumberInputGroup>
        </NumberInput>
        <NumberInput value={tracking} onValueChange={(value) => setTracking(value)} min={-4} max={12}>
          <NumberInputScrubArea>Tracking</NumberInputScrubArea>
          <NumberInputGroup style={{ gridTemplateColumns: "minmax(0, 1fr)" }}>
            <NumberInputControl aria-label="Tracking" />
          </NumberInputGroup>
        </NumberInput>
        <NumberInput
          value={scale}
          onValueChange={(value) => setScale(value)}
          min={0.5}
          max={1.5}
          step={0.05}
          format={{ style: "percent" }}
        >
          <NumberInputScrubArea>Scale</NumberInputScrubArea>
          <NumberInputGroup style={{ gridTemplateColumns: "minmax(0, 1fr)" }}>
            <NumberInputControl aria-label="Scale" />
          </NumberInputGroup>
        </NumberInput>
      </div>
      <div
        style={{
          display: "grid",
          placeItems: "center",
          minHeight: "6rem",
          overflow: "hidden",
          borderRadius: `${radius ?? 0}px`,
          background: "var(--sd-muted)",
        }}
      >
        <span
          style={{
            fontSize: "1.25rem",
            fontWeight: "600",
            letterSpacing: `${tracking ?? 0}px`,
            scale: String(scale ?? 1),
          }}
        >
          Typography
        </span>
      </div>
    </div>
  )
}

export { Example }
