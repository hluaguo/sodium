import { ChartBrush } from "@/components/ui/chart-brush"

const readings = [
  18, 21, 19, 17, 24, 30, 22, 18, 28, 35, 37, 26, 32, 41, 45, 36, 39, 52, 47, 41, 38, 28, 32, 31, 33, 37, 50, 46, 39,
  37, 47, 52, 57, 54, 45, 61, 65, 54, 51, 57, 66, 72, 69, 77, 67, 62, 66, 73,
]
const points = readings.map((value, i) => ({
  value,
  label: (i < 30 ? "Sep " : "Oct ") + (i < 30 ? i + 1 : i - 29),
}))

export function Example(props: { showLabels?: boolean; disabled?: boolean } = {}) {
  return (
    <div style={{ width: "min(100%,32rem)" }}>
      <ChartBrush
        label="Date range"
        points={points}
        defaultValue={[14, 37]}
        minPoints={4}
        showLabels={props.showLabels}
        disabled={props.disabled}
      />
    </div>
  )
}
