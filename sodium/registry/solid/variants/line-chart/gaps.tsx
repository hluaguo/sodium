import { LineChart } from "@/components/ui/line-chart"

const points = [4, 5, 2, 3, null, null, 0, -2, -3, -2, 1, 3, 7, 6, null, 5, 4, 2, -1, 0, 2, 3, 6, 7].map(
  (value, i) => ({
    label: String(i).padStart(2, "0") + ":00",
    value,
  }),
)

export function Example() {
  return (
    <div style={{ width: "min(100%,36rem)" }}>
      <LineChart
        label="Net change"
        points={points}
        defaultValue={4}
        area
        formatValue={(value) => (value > 0 ? "+" + value : String(value))}
      />
    </div>
  )
}
