import { createMemo, createSignal } from "solid-js"
import { LineChart } from "@/components/ui/line-chart"
import { ChartBrush, type BrushRange } from "@/components/ui/chart-brush"

const readings = [
  18, 21, 19, 17, 24, 30, 22, 18, 28, 35, 37, 26, 32, 41, 45, 36, 39, 52, 47, 41, 38, 28, 32, 31, 33, 37, 50, 46, 39,
  37, 47, 52, 57, 54, 45, 61, 65, 54, 51, 57, 66, 72, 69, 77, 67, 62, 66, 73,
]
const points = readings.map((value, i) => ({
  value,
  label: (i < 30 ? "Sep " : "Oct ") + (i < 30 ? i + 1 : i - 29),
}))

export function Example() {
  const [range, setRange] = createSignal<BrushRange>([20, 40])
  const visible = createMemo(() => points.slice(range()[0], range()[1] + 1))
  return (
    <div style={{ display: "grid", gap: "1.5rem", width: "min(100%,36rem)" }}>
      <LineChart label="Signups" points={visible()} area />
      <ChartBrush label="Visible dates" points={points} minPoints={5} value={range()} onValueChange={setRange} />
    </div>
  )
}
