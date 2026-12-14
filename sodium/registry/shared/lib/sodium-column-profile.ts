import type { ColumnValue, ColumnFilter } from "@/lib/sodium-column-summary"
import type { Distribution, DistributionBin } from "@/lib/sodium-distribution"

export type ColumnProfileProps = {
  title: string
  values: readonly ColumnValue[]
  categorical?: boolean
  limit?: number
  filter?: ColumnFilter | null
  onFilterChange?: (filter: ColumnFilter | null) => void
}

export const profileBins = 12
const format = new Intl.NumberFormat("en-US", { maximumSignificantDigits: 7 })
export function profileNumber(number: number) {
  const magnitude = Math.abs(number)
  return magnitude > 1e9 || (magnitude > 0 && magnitude < 0.0001) ? number.toExponential(3) : format.format(number)
}

export function profileRanges(numbers: Distribution) {
  const bins = numbers.bins(profileBins)
  const peak = Math.max(...bins.map((bin) => bin.count))
  return { bins, initial: bins.findIndex((bin) => bin.count === peak) }
}

export function rangeFilter({ start, end, inclusiveEnd }: DistributionBin): ColumnFilter {
  return { kind: "range", start, end, inclusiveEnd }
}

export function rangeSelected(filter: ColumnFilter | null | undefined, bin: DistributionBin) {
  return (
    filter?.kind === "range" &&
    filter.start === bin.start &&
    filter.end === bin.end &&
    filter.inclusiveEnd === bin.inclusiveEnd
  )
}

export function filterLabel(filter: ColumnFilter) {
  if (filter.kind === "empty") return "Empty"
  if (filter.kind === "value") return filter.value
  const start = profileNumber(filter.start)
  if (filter.start === filter.end) return start
  return start + (filter.inclusiveEnd ? " to " : " to under ") + profileNumber(filter.end)
}
