"use client"
import { useState } from "react"
import { ColumnProfile, type ColumnFilter } from "@/components/ui/column-profile"
import { matchesColumn } from "@/lib/sodium-column-summary"

const minutes = [14, 18, 10, 15, 34, null, 17, 15, 24, 12, 18, 22, 21, null, 23, 25, 15, 16, 29, 17, 19, 18, 31]

export function Example() {
  const [filter, setFilter] = useState<ColumnFilter | null>(null)
  return (
    <div style={{ display: "grid", justifyItems: "center", gap: "0.75rem", width: "100%", minWidth: "0" }}>
      <ColumnProfile title="Minutes per trip" values={minutes} filter={filter} onFilterChange={setFilter} />
      <span role="status" style={{ fontSize: "0.8125rem" }}>
        {minutes.filter((value) => matchesColumn(value, filter)).length} of {minutes.length} trips
      </span>
    </div>
  )
}
