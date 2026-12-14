import { createSignal } from "solid-js"
import { ColumnProfile, type ColumnFilter } from "@/components/ui/column-profile"
import { matchesColumn } from "@/lib/sodium-column-summary"

const minutes = [14, 18, 10, 15, 34, null, 17, 15, 24, 12, 18, 22, 21, null, 23, 25, 15, 16, 29, 17, 19, 18, 31]

export function Example() {
  const [filter, setFilter] = createSignal<ColumnFilter | null>(null)
  return (
    <div style={{ display: "grid", "justify-items": "center", gap: "0.75rem", width: "100%", "min-width": "0" }}>
      <ColumnProfile title="Minutes per trip" values={minutes} filter={filter()} onFilterChange={setFilter} />
      <span role="status" style={{ "font-size": "0.8125rem" }}>
        {minutes.filter((value) => matchesColumn(value, filter())).length} of {minutes.length} trips
      </span>
    </div>
  )
}
