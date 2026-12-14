"use client"
import { useMemo, useRef, useState } from "react"
import { filterLabel } from "@/lib/sodium-column-profile"
import { toCsv } from "@/lib/sodium-csv"
import { datasetSize, type CsvDataset } from "@/lib/sodium-csv-import"
import { exportSheet, indexSheet, matchSheet, searchSheet, type DataExplorerProps } from "@/lib/sodium-data-explorer"
import { downloadText } from "@/lib/sodium-download-text"
import { Button } from "./button"
import { ColumnProfile, type ColumnFilter } from "./column-profile"
import { CopyButton } from "./copy-button"
import { CsvImport } from "./csv-import"
import { DataTable, type TableSort } from "./data-table"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "./dialog"
import { Input, InputClear, InputGroup } from "./input"
import { Select, SelectContent, SelectItem, SelectTrigger } from "./select"
import "./data-explorer.css"

export type { CsvDataset } from "@/lib/sodium-csv-import"
export type { DataExplorerProps, DatasetExport } from "@/lib/sodium-data-explorer"

export function DataExplorer(props: DataExplorerProps = {}) {
  const Heading = `h${props.headingLevel ?? 1}` as const
  const [opened, setOpened] = useState<CsvDataset>()
  const [dialog, setDialog] = useState(false)
  const [query, setQuery] = useState("")
  const [choice, setChoice] = useState<number>()
  const [filter, setFilter] = useState<ColumnFilter | null>(null)
  const [sort, setSort] = useState<TableSort | null>(null)
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<readonly string[]>([])
  const [error, setError] = useState("")
  const data = opened ?? props.initialData
  const sheet = useMemo(() => data && indexSheet(data, props.defaultColumn), [data, props.defaultColumn])
  const column = choice ?? sheet?.initial ?? 0
  const field = sheet?.columns[column]
  const found = useMemo(() => (sheet ? searchSheet(sheet, query) : []), [sheet, query])
  const values = useMemo(() => found.map((row) => row.fields[column]), [found, column])
  const rows = useMemo(() => matchSheet(found, column, filter), [found, column, filter])
  const count = selected.length || rows.length
  const search = useRef<HTMLInputElement>(null)

  function narrow(next: ColumnFilter | null) {
    setFilter(next)
    setPage(1)
    setSelected([])
    setError("")
  }
  async function replace(next?: CsvDataset) {
    if (next && props.onImport) await props.onImport(next)
    setOpened(next)
    setChoice(undefined)
    setSort(null)
    setQuery("")
    narrow(null)
    setDialog(false)
  }
  async function save() {
    if (!data || !sheet || !count) return
    setError("")
    try {
      const file = exportSheet(data, sheet.columns, rows, sort, selected)
      if (props.onExport) await props.onExport(file)
      else downloadText(file.name, file.csv, "text/csv;charset=utf-8")
    } catch (error) {
      setError(error instanceof Error && error.message ? error.message : "Could not export the rows. Try again.")
    }
  }

  return (
    <div data-slot="data-explorer">
      {data && sheet ? (
        <div data-sd-explorer-page="">
          <header data-slot="data-explorer-header">
            <div>
              <Heading data-slot="data-explorer-title">{data.name}</Heading>
              <span data-sd-explorer-size="">{datasetSize(data)}</span>
            </div>
            <div data-sd-explorer-actions="">
              {opened && (
                <Button variant="ghost" onClick={() => replace()}>
                  Close file
                </Button>
              )}
              <Dialog open={dialog} onOpenChange={setDialog}>
                <DialogTrigger>Open CSV</DialogTrigger>
                <DialogContent data-sd-explorer-dialog="">
                  <DialogTitle>Open CSV</DialogTitle>
                  <CsvImport onImport={replace} />
                </DialogContent>
              </Dialog>
              <Button onClick={save} disabled={!count}>
                <svg
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M8 2v8m-3-3 3 3 3-3M2 10v3a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-3" />
                </svg>
                {selected.length ? `Export ${count} selected` : `Export ${count} ${count === 1 ? "row" : "rows"}`}
              </Button>
            </div>
          </header>
          {error && (
            <span data-sd-explorer-error="" role="alert">
              {error}
            </span>
          )}
          <div data-sd-explorer-body="">
            <section data-slot="data-explorer-records" aria-label="Records">
              <div data-sd-explorer-search="">
                <InputGroup>
                  <svg
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <circle cx="7" cy="7" r="4.5" />
                    <path d="m10 10 3.5 3.5" />
                  </svg>
                  <Input
                    ref={search}
                    type="search"
                    aria-label="Search rows"
                    placeholder="Search all columns"
                    value={query}
                    onValueChange={(value) => {
                      setQuery(value)
                      narrow(null)
                    }}
                  />
                  <InputClear aria-label="Clear row search" />
                </InputGroup>
                {!!selected.length && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSelected([])
                      search.current?.focus()
                    }}
                  >
                    Clear selection
                  </Button>
                )}
              </div>
              {filter && (
                <div data-sd-explorer-filter="">
                  <span>
                    {field?.label} · {filterLabel(filter)}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      narrow(null)
                      search.current?.focus()
                    }}
                  >
                    Clear filter
                  </Button>
                </div>
              )}
              <DataTable
                label="Data"
                rows={rows}
                columns={sheet.columns}
                rowId={(row) => row.id}
                rowLabel={(row) => "row " + row.id}
                renderCell={(row, col) =>
                  col.id === "0" ? (
                    <Dialog>
                      <DialogTrigger
                        variant="ghost"
                        size="sm"
                        data-sd-explorer-row=""
                        aria-label={"Inspect row " + row.id}
                      >
                        <span>{row.fields[0]?.trim() || "View row"}</span>
                        <svg
                          viewBox="0 0 16 16"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="m6 4 4 4-4 4" />
                        </svg>
                      </DialogTrigger>
                      <DialogContent data-sd-explorer-record="">
                        <DialogTitle>Row {row.id}</DialogTitle>
                        <dl>
                          {data.columns.map((label, index) => (
                            <div key={label}>
                              <dt>{label}</dt>
                              <dd>{row.fields[index] || <span>Empty</span>}</dd>
                            </div>
                          ))}
                        </dl>
                        <CopyButton
                          label="Copy row"
                          text={toCsv([row.fields], { delimiter: "\t", escapeFormulas: true })}
                        />
                      </DialogContent>
                    </Dialog>
                  ) : (
                    <span data-sd-explorer-cell="">
                      {row.fields[Number(col.id)]?.trim() || <span data-sd-explorer-empty="">—</span>}
                    </span>
                  )
                }
                pageSize={props.pageSize ?? 8}
                page={page}
                onPageChange={setPage}
                sort={sort}
                onSortChange={setSort}
                selectable
                selected={selected}
                onSelectionChange={setSelected}
                emptyMessage="No rows match. Try a different search or clear the filter."
              />
            </section>
            {field && (
              <aside data-slot="data-explorer-inspector" aria-label="Inspect a column">
                <div data-sd-explorer-select="">
                  <span>Column</span>
                  <Select
                    items={sheet.items}
                    value={String(column)}
                    onValueChange={(value) => {
                      if (typeof value !== "string" || value === String(column)) return
                      setChoice(Number(value))
                      if (filter) narrow(null)
                    }}
                  >
                    <SelectTrigger aria-label="Inspect column" />
                    <SelectContent data-sd-explorer-columns="">
                      {sheet.items.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <ColumnProfile
                  title={field.label}
                  values={values}
                  categorical={field.align !== "end"}
                  filter={filter}
                  onFilterChange={narrow}
                />
              </aside>
            )}
          </div>
        </div>
      ) : (
        <CsvImport onImport={replace} />
      )}
    </div>
  )
}
