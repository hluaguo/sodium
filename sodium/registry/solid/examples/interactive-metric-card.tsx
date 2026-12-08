import { InteractiveMetricCard } from "@/components/ui/interactive-metric-card"

export function Example(props: { value?: number; trend?: "up" | "down" | "neutral" } = {}) {
  return (
    <div style={{ width: "min(100%, 20rem)", "min-width": "0" }}>
      <InteractiveMetricCard
        label="Completed runs"
        value={props.value ?? 1284}
        change={props.trend === "down" ? "−8.2%" : props.trend === "neutral" ? "0%" : "+12.4%"}
        trend={props.trend ?? "up"}
        series={[22, 34, 28, 43, 37, 54, 46, 65, 56, 76, 61, 92]}
        detail="Compared with the previous 7 days · 97% successful."
      />
    </div>
  )
}
