import { DistributionExplorer } from "@/components/ui/distribution-explorer"

const counts = [1, 3, 6, 13, 23, 38, 53, 60, 56, 48, 37, 29, 24, 17, 12, 10, 9, 7, 4, 5, 3, 2, 1, 1]
const samples = counts.flatMap((count, i) =>
  Array.from({ length: count }, (_, j) => 32 + i * 8 + (i === counts.length - 1 ? 8 : (j * 8) / count)),
)
const baseline = { label: "last week", samples: samples.map((value) => 12 + value * 1.08) }

export function Example() {
  return <DistributionExplorer title="Query latency" samples={samples} unit="ms" baseline={baseline} better="lower" />
}
