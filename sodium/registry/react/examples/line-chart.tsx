import { LineChart } from "@/components/ui/line-chart"

const current = [
  410, 478, 452, 615, 520, 486, 601, 642, 577, 650, 728, 768, 665, 708, 632, 602, 656, 771, 804, 726, 825, 868, 796,
  788, 812, 934, 862, 918,
]
const previous = [
  346, 394, 415, 372, 476, 495, 420, 488, 528, 496, 520, 444, 468, 576, 596, 510, 514, 580, 693, 620, 581, 614, 688,
  709, 677, 706, 680, 744,
]
const points = current.map((value, index) => ({ label: "Jun " + (index + 1), value, comparison: previous[index] }))
const single = points.map(({ label, value }) => ({ label, value }))

export function Example(props: { area?: boolean; compare?: boolean; zeroBased?: boolean } = {}) {
  return (
    <div style={{ width: "min(100%, 36rem)" }}>
      <LineChart
        label="Visitors"
        points={props.compare === false ? single : points}
        area={props.area ?? true}
        zeroBased={props.zeroBased}
        defaultValue={20}
      />
    </div>
  )
}
