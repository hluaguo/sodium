import { Histogram } from "@/components/ui/histogram"

const counts = [1, 3, 4, 7, 11, 18, 26, 33, 38, 35, 29, 21, 14, 10, 8, 9, 13, 17, 12, 8, 6, 4, 2, 1]
const samples = counts.flatMap((count, i) =>
  Array.from({ length: count }, (_, j) => 40 + i * 5 + (i === counts.length - 1 ? 5 : (j * 5) / count)),
)

export function Example(props: { bins?: number } = {}) {
  return (
    <div style={{ width: "min(100%, 26rem)" }}>
      <Histogram label="Response time" samples={samples} unit="ms" bins={props.bins} />
    </div>
  )
}
