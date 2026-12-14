import { Dynamic } from "@solidjs/web"
import { createMemo, createSignal, For, Show } from "solid-js"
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
  const [opened, setOpened] = createSignal<CsvDataset>()
  const [dialog, setDialog] = createSignal(false)
  const [query, setQuery] = createSignal("")
  const [choice, setChoice] = createSignal<number>()
  const [filter, setFilter] = createSignal<ColumnFilter | null>(null)
  const [sort, setSort] = createSignal<TableSort | null>(null)
  const [page, setPage] = createSignal(1)
  const [selected, setSelected] = createSignal<readonly string[]>([])
  const [error, setError] = createSignal("")
  const data = () => opened() ?? props.initialData
  const sheet = createMemo(() => data() && indexSheet(data()!, props.defaultColumn))
  const column = () => choice() ?? sheet()?.initial ?? 0
  const field = createMemo(() => sheet()?.columns[column()])
  const found = createMemo(() => (sheet() ? searchSheet(sheet()!, query()) : []))
  const values = createMemo(() => found().map((row) => row.fields[column()]))
  const rows = createMemo(() => matchSheet(found(), column(), filter()))
  const count = () => selected().length || rows().length
  let search: HTMLInputElement | undefined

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
    const current = data()
    if (!current || !count()) return
    setError("")
    try {
      const file = exportSheet(current, sheet()!.columns, rows(), sort(), selected())
      if (props.onExport) await props.onExport(file)
      else downloadText(file.name, file.csv, "text/csv;charset=utf-8")
    } catch (error) {
      setError(error instanceof Error && error.message ? error.message : "Could not export the rows. Try again.")
    }
  }

  return (
    <div data-slot="data-explorer">
      <Show when={data()} fallback={<CsvImport onImport={replace} />}>
        {(current) => (
          <div data-sd-explorer-page="">
            <header data-slot="data-explorer-header">
              <div>
                <Dynamic component={`h${props.headingLevel ?? 1}` as const} data-slot="data-explorer-title">
                  {current().name}
                </Dynamic>
                <span data-sd-explorer-size="">{datasetSize(current())}</span>
              </div>
              <div data-sd-explorer-actions="">
                <Show when={opened()}>
                  <Button variant="ghost" onClick={() => replace()}>
                    Close file
                  </Button>
                </Show>
                <Dialog open={dialog()} onOpenChange={setDialog}>
                  <DialogTrigger>Open CSV</DialogTrigger>
                  <DialogContent data-sd-explorer-dialog="">
                    <DialogTitle>Open CSV</DialogTitle>
                    <CsvImport onImport={replace} />
                  </DialogContent>
                </Dialog>
                <Button onClick={save} disabled={!count()}>
                  <svg
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M8 2v8m-3-3 3 3 3-3M2 10v3a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-3" />
                  </svg>
                  {selected().length
                    ? `Export ${count()} selected`
                    : `Export ${count()} ${count() === 1 ? "row" : "rows"}`}
                </Button>
              </div>
            </header>
            <Show when={error()}>
              <span data-sd-explorer-error="" role="alert">
                {error()}
              </span>
            </Show>
            <div data-sd-explorer-body="">
              <section data-slot="data-explorer-records" aria-label="Records">
                <div data-sd-explorer-search="">
                  <InputGroup>
                    <svg
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.5"
                      stroke-linecap="round"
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
                      value={query()}
                      onValueChange={(value) => {
                        setQuery(value)
                        narrow(null)
                      }}
                    />
                    <InputClear aria-label="Clear row search" />
                  </InputGroup>
                  <Show when={selected().length}>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelected([])
                        search?.focus()
                      }}
                    >
                      Clear selection
                    </Button>
                  </Show>
                </div>
                <Show when={filter()}>
                  {(active) => (
                    <div data-sd-explorer-filter="">
                      <span>
                        {field()?.label} · {filterLabel(active())}
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          narrow(null)
                          search?.focus()
                        }}
                      >
                        Clear filter
                      </Button>
                    </div>
                  )}
                </Show>
                <DataTable
                  label="Data"
                  rows={rows()}
                  columns={sheet()!.columns}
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
                            stroke-width="1.5"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            aria-hidden="true"
                          >
                            <path d="m6 4 4 4-4 4" />
                          </svg>
                        </DialogTrigger>
                        <DialogContent data-sd-explorer-record="">
                          <DialogTitle>Row {row.id}</DialogTitle>
                          <dl>
                            <For each={current().columns}>
                              {(label, index) => (
                                <div>
                                  <dt>{label}</dt>
                                  <dd>{row.fields[index()] || <span>Empty</span>}</dd>
                                </div>
                              )}
                            </For>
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
                  page={page()}
                  onPageChange={setPage}
                  sort={sort()}
                  onSortChange={setSort}
                  selectable
                  selected={selected()}
                  onSelectionChange={setSelected}
                  emptyMessage="No rows match. Try a different search or clear the filter."
                />
              </section>
              <Show when={field()}>
                {(item) => (
                  <aside data-slot="data-explorer-inspector" aria-label="Inspect a column">
                    <div data-sd-explorer-select="">
                      <span>Column</span>
                      <Select
                        items={sheet()!.items}
                        value={String(column())}
                        onValueChange={(value) => {
                          if (typeof value !== "string" || value === String(column())) return
                          setChoice(Number(value))
                          if (filter()) narrow(null)
                        }}
                      >
                        <SelectTrigger aria-label="Inspect column" />
                        <SelectContent data-sd-explorer-columns="">
                          <For each={sheet()!.items} keyed={(option) => option.value}>
                            {(option) => <SelectItem value={option().value}>{option().label}</SelectItem>}
                          </For>
                        </SelectContent>
                      </Select>
                    </div>
                    <ColumnProfile
                      title={item().label}
                      values={values()}
                      categorical={item().align !== "end"}
                      filter={filter()}
                      onFilterChange={narrow}
                    />
                  </aside>
                )}
              </Show>
            </div>
          </div>
        )}
      </Show>
    </div>
  )
}
