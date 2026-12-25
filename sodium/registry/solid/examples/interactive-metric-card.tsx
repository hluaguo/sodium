import { InteractiveMetricCard } from "@/components/ui/interactive-metric-card"

const days = ["Friday", "Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"]
const runs = [188, 142, 151, 196, 201, 192, 214]

export function Example() {
  return (
    <div style={{ width: "min(100%, 20rem)", "min-width": "0" }}>
      <InteractiveMetricCard
        label="Completed runs, last 7 days"
        value={runs.reduce((total, count) => total + count, 0)}
        change="+12.4%"
        trend="up"
        seriesLabel="Completed runs by day"
        series={runs}
        labels={days}
        detail="The 7 days before had 1,142 runs. Thursday was the busiest day so far."
      />
    </div>
  )
}
