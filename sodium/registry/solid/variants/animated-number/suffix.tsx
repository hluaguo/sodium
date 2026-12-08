import { AnimatedNumber } from "@/components/ui/animated-number"

function Example() {
  return (
    <div style={{ display: "grid", "grid-template-columns": "repeat(3, auto)", gap: "2rem", "text-align": "center" }}>
      <div style={{ display: "grid", gap: "0.25rem" }}>
        <strong style={{ "font-size": "1.5rem" }}>
          <AnimatedNumber label="Uptime" value={99.98} fractionDigits={2} suffix="%" />
        </strong>
        <span style={{ color: "var(--sd-muted-fg)", "font-size": "var(--sd-text-sm)" }}>Uptime</span>
      </div>
      <div style={{ display: "grid", gap: "0.25rem" }}>
        <strong style={{ "font-size": "1.5rem" }}>
          <AnimatedNumber label="p95 latency" value={182} suffix=" ms" />
        </strong>
        <span style={{ color: "var(--sd-muted-fg)", "font-size": "var(--sd-text-sm)" }}>p95 latency</span>
      </div>
      <div style={{ display: "grid", gap: "0.25rem" }}>
        <strong style={{ "font-size": "1.5rem" }}>
          <AnimatedNumber label="Error rate" value={0.4} fractionDigits={1} suffix="%" />
        </strong>
        <span style={{ color: "var(--sd-muted-fg)", "font-size": "var(--sd-text-sm)" }}>Error rate</span>
      </div>
    </div>
  )
}

export { Example }
