import { createSignal } from "solid-js"
import { DataTable, type TableColumn } from "@/components/ui/data-table"
import { Input, InputClear, InputGroup } from "@/components/ui/input"
import { filterRows } from "@/lib/sodium-table-view"

const locations = [
  { city: "Hong Kong", region: "Asia", code: "HKG" },
  { city: "Helsinki", region: "Europe", code: "HEL" },
  { city: "Kyoto", region: "Asia", code: "KYO" },
  { city: "Lyon", region: "Europe", code: "LYN" },
]
const columns: TableColumn<(typeof locations)[number]>[] = [
  { id: "city", label: "City", value: (row) => row.city },
  { id: "region", label: "Region", value: (row) => row.region },
  { id: "code", label: "ID", value: (row) => row.code, sortable: false },
]

export function Example() {
  const [query, setQuery] = createSignal("")
  return (
    <div style={{ width: "min(100%, 28rem)", display: "grid", gap: "1rem" }}>
      <InputGroup>
        <Input
          aria-label="Search locations"
          type="search"
          value={query()}
          onValueChange={setQuery}
          placeholder="Search by city, region or ID"
        />
        <InputClear aria-label="Clear location search" />
      </InputGroup>
      <DataTable
        label="Locations"
        columns={columns}
        rowId={(row) => row.code}
        rows={filterRows(locations, columns, query())}
        emptyMessage="No matching locations"
      />
    </div>
  )
}
