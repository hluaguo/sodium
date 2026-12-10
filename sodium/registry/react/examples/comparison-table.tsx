import { ComparisonTable } from "@/components/ui/comparison-table"

const columns = [
  { id: "current", label: "Current" },
  { id: "next", label: "Candidate" },
  { id: "target", label: "Target" },
]
const rows = [
  { id: "build", label: "Build time", unit: "s", values: { current: "42.8", next: "28.4", target: "25.0" } },
  { id: "start", label: "Cold start", unit: "ms", values: { current: "186", next: "112", target: "100" } },
  { id: "memory", label: "Peak memory", unit: "MB", values: { current: "240", next: "172", target: "160" } },
  { id: "bundle", label: "Bundle size", unit: "kB", values: { current: "94.2", next: "72.8", target: "70.0" } },
]

export function Example() {
  return (
    <ComparisonTable
      title="Build benchmarks"
      columns={columns}
      rows={rows}
      defaultValue={{ row: "start", column: "next" }}
    />
  )
}
