import { createMemo, createSignal } from "solid-js"
import { DataTable, type TableColumn, type TableSort } from "@/components/ui/data-table"
import { Button } from "@/components/ui/button"
import { Input, InputClear, InputGroup } from "@/components/ui/input"
import { filterRows, sortRows } from "@/lib/sodium-table-view"
import { toCsv } from "@/lib/sodium-csv"
import { downloadText } from "@/lib/sodium-download-text"

const pages = [
  { path: "/notes", views: 1887 },
  { path: "/work", views: 5210 },
  { path: "/notes/process", views: 892 },
  { path: "/photos", views: 1100 },
  { path: "/notes/space", views: 617 },
  { path: "/work/print", views: 423 },
]
const columns: TableColumn<(typeof pages)[number]>[] = [
  { id: "path", label: "Page", value: (row) => row.path },
  { id: "views", label: "Views", value: (row) => row.views, align: "end" },
]

export function Example() {
  const [query, setQuery] = createSignal("")
  const [page, setPage] = createSignal(1)
  const [sort, setSort] = createSignal<TableSort | null>({ column: "views", direction: "desc" })
  const [selected, setSelected] = createSignal<string[]>([])
  const rows = createMemo(() => filterRows(pages, columns, query()))
  const count = () => selected().length || rows().length
  function save() {
    const ordered = sortRows(rows(), columns, sort())
    const ids = new Set(selected())
    const chosen = ids.size ? ordered.filter((row) => ids.has(row.path)) : ordered
    const csv = toCsv([["Page", "Views"], ...chosen.map((row) => [row.path, row.views])], { escapeFormulas: true })
    downloadText("pages.csv", csv, "text/csv;charset=utf-8")
  }
  return (
    <div style={{ width: "min(100%,32rem)", display: "grid", gap: "1rem", "min-width": 0 }}>
      <InputGroup>
        <Input
          aria-label="Filter pages"
          placeholder="Filter by path"
          value={query()}
          onValueChange={(next) => {
            setQuery(next)
            setSelected([])
            setPage(1)
          }}
        />
        <InputClear aria-label="Clear page filter" />
      </InputGroup>
      <DataTable
        label="Page views by path"
        rows={rows()}
        columns={columns}
        rowId={(row) => row.path}
        rowLabel={(row) => row.path}
        sort={sort()}
        onSortChange={setSort}
        page={page()}
        pageSize={3}
        onPageChange={setPage}
        selectable
        selected={selected()}
        onSelectionChange={setSelected}
        emptyMessage="No matching pages"
      />
      <Button disabled={!count()} onClick={save}>
        {selected().length
          ? "Export " + count() + " selected"
          : "Export " + count() + (count() === 1 ? " row" : " rows")}
      </Button>
    </div>
  )
}
