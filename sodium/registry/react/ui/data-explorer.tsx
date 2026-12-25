"use client"
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { filterLabel, profileNumber } from "@/lib/sodium-column-profile"
import { toCsv } from "@/lib/sodium-csv"
import { datasetSize, type CsvDataset } from "@/lib/sodium-csv-import"
import {
  exportSheet,
  fieldStats,
  indexSheet,
  matchSheet,
  revealColumn,
  searchSheet,
  sheetCoverage,
  spotlightRow,
  statValue,
  trackExplorerMetric,
  type DataExplorerProps,
} from "@/lib/sodium-data-explorer"
import { downloadText } from "@/lib/sodium-download-text"
import { AnimatedNumber } from "./animated-number"
import { Button } from "./button"
import { ColumnProfile, type ColumnFilter } from "./column-profile"
import { CopyButton } from "./copy-button"
import { CsvImport } from "./csv-import"
import { DataTable, type TableSort } from "./data-table"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "./dialog"
import { Input, InputClear, InputGroup } from "./input"
import { ProgressRing } from "./progress-ring"
import { Select, SelectContent, SelectItem, SelectTrigger } from "./select"
import "./data-explorer.css"

export type { CsvDataset } from "@/lib/sodium-csv-import"
export type { DataExplorerProps, DatasetExport } from "@/lib/sodium-data-explorer"

function Meter(props: { ratio: number }) {
  return (
    <span data-sd-explorer-meter="" aria-hidden="true">
      <span style={{ transform: `scaleX(${props.ratio})` }} />
    </span>
  )
}

function Metric(props: {
  label: string
  value: number | string | undefined
  precision?: number
  suffix?: string
  detail: ReactNode
  children: ReactNode
}) {
  return (
    <div data-sd-explorer-metric="" onPointerMove={trackExplorerMetric}>
      <div data-sd-explorer-plane="">
        <div data-sd-explorer-readout="">
          <span>{props.label}</span>
          <strong>
            {typeof props.value === "number" ? (
              <AnimatedNumber
                value={props.value}
                label={props.label}
                fractionDigits={props.precision}
                suffix={props.suffix}
              />
            ) : (
              (props.value ?? "—")
            )}
          </strong>
          <div data-sd-explorer-detail="">{props.detail}</div>
        </div>
        <div data-sd-explorer-figure="" aria-hidden="true">
          {props.children}
        </div>
      </div>
    </div>
  )
}

function RecordFields(props: { columns: readonly string[]; fields: readonly string[] }) {
  return (
    <dl>
      {props.columns.map((label, index) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{props.fields[index]?.trim() ? props.fields[index] : <span>Empty</span>}</dd>
        </div>
      ))}
    </dl>
  )
}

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
  const numeric = field?.align === "end"
  const coverage = useMemo(
    () => sheetCoverage(rows, sheet?.columns.length ?? 0, sheet?.rows.length ?? 0),
    [rows, sheet],
  )
  const stats = useMemo(() => fieldStats(rows, column, numeric), [rows, column, numeric])
  const spotlight = useMemo(
    () => spotlightRow(rows, sheet?.columns ?? [], sort, page, props.pageSize ?? 8, selected),
    [rows, sheet, sort, page, props.pageSize, selected],
  )
  const count = selected.length || rows.length
  const search = useRef<HTMLInputElement>(null)
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => revealColumn(root.current, column), [sheet, column, !rows.length])

  function narrow(next: ColumnFilter | null) {
    setFilter(next)
    setPage(1)
    setSelected([])
    setError("")
  }
  function inspect(value: unknown) {
    if (typeof value !== "string" || value === String(column)) return
    setChoice(Number(value))
    if (filter) narrow(null)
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
    <div ref={root} data-slot="data-explorer">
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
                <DialogTrigger>
                  <svg
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M2 6V3a1 1 0 0 1 1-1h3l2 2h5a1 1 0 0 1 1 1v1M2 6.5h12a1 1 0 0 1 1 1.2l-1.2 5.5a1 1 0 0 1-1 .8H3.2a1 1 0 0 1-1-.8L1 7.7a1 1 0 0 1 1-1.2Z" />
                  </svg>
                  Open CSV
                </DialogTrigger>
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

          <section data-sd-explorer-metrics="" aria-label="Dataset summary">
            <Metric
              label="Visible rows"
              value={rows.length}
              detail={
                <>
                  <span>of {profileNumber(data.rows.length)} total</span>
                  <Meter ratio={rows.length / Math.max(1, data.rows.length)} />
                </>
              }
            >
              <div data-sd-explorer-dots="">
                {coverage.density.map((amount, index) => (
                  <span key={index} style={{ opacity: 0.15 + 0.85 * amount }} />
                ))}
              </div>
            </Metric>
            <Metric
              label="Schema columns"
              value={sheet.columns.length}
              detail={`${sheet.numeric} numeric · ${sheet.columns.length - sheet.numeric} categorical`}
            >
              <div data-sd-explorer-types="">
                {sheet.columns.map((col) => (
                  <span key={col.id} data-kind={col.align === "end" ? "number" : "text"} />
                ))}
              </div>
            </Metric>
            <Metric
              label="Data completeness"
              value={coverage.percent}
              precision={1}
              suffix="%"
              detail={`${profileNumber(coverage.populated)} of ${profileNumber(coverage.cells)} cells filled`}
            >
              <ProgressRing value={coverage.percent} label="Populated cells" />
            </Metric>
            <Metric
              label={`${numeric ? "Mean" : "Top value"} · ${field?.label ?? ""}`}
              value={numeric ? stats.mean : stats.top}
              precision={2}
              detail={
                numeric ? (
                  `Median ${statValue(stats.median)}`
                ) : (
                  <span>
                    <AnimatedNumber value={stats.distinct} label="Distinct values in summary" />{" "}
                    {stats.distinct === 1 ? "distinct value" : "distinct values"}
                  </span>
                )
              }
            >
              <div data-sd-explorer-bins="" data-categorical={numeric ? undefined : ""}>
                {stats.bars.map((amount, index) => (
                  <span key={index} style={{ transform: `scale${numeric ? "Y" : "X"}(${amount})` }} />
                ))}
              </div>
            </Metric>
          </section>
          <div data-sd-explorer-schema="" role="group" aria-label="Dataset columns">
            {sheet.columns.map((item) => (
              <Button
                key={item.id}
                variant="ghost"
                aria-label={"Inspect " + item.label + " column"}
                aria-pressed={item.id === String(column) ? "true" : "false"}
                aria-description={`${item.align === "end" ? "Numeric" : "Categorical"}, ${Math.round(100 * coverage.ratios[Number(item.id)])}% filled`}
                onClick={() => inspect(item.id)}
              >
                <span data-sd-explorer-glyph="" aria-hidden="true">
                  {item.align === "end" ? "#" : "Aa"}
                </span>
                <span data-sd-explorer-label="">{item.label}</span>
                <Meter ratio={coverage.ratios[Number(item.id)]} />
              </Button>
            ))}
          </div>
          <div data-sd-explorer-body="">
            <section data-slot="data-explorer-records" aria-label="Records">
              <div data-sd-explorer-search="">
                <span data-sd-explorer-heading="">Records</span>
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
                  <div data-sd-explorer-selection="">
                    <span>{selected.length} selected</span>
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
                  </div>
                )}
              </div>
              {filter && (
                <div key={filterLabel(filter)} data-sd-explorer-filter="">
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
                        data-current={col.id === String(column) ? "" : undefined}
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
                        <RecordFields columns={data.columns} fields={row.fields} />
                        <CopyButton
                          label="Copy row"
                          text={toCsv([row.fields], { delimiter: "\t", escapeFormulas: true })}
                        />
                      </DialogContent>
                    </Dialog>
                  ) : (
                    <span data-sd-explorer-cell="" data-current={col.id === String(column) ? "" : undefined}>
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
                  <span data-sd-explorer-heading="">Column profile</span>
                  <Select items={sheet.items} value={String(column)} onValueChange={inspect}>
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
                  key={field.id}
                  title={field.label}
                  values={values}
                  categorical={field.align !== "end"}
                  filter={filter}
                  onFilterChange={narrow}
                />

                <section data-sd-explorer-quality="" aria-label="Column quality">
                  <div data-sd-explorer-completeness="">
                    <span>Completeness</span>
                    <Meter ratio={coverage.ratios[column]} />
                    <span>{rows.length ? `${(coverage.ratios[column] * 100).toFixed(1)}%` : "—"}</span>
                  </div>
                  <dl>
                    <div>
                      <dt>Distinct</dt>
                      <dd>
                        <AnimatedNumber value={stats.distinct} label="Distinct values" />
                      </dd>
                    </div>
                    <div>
                      <dt>Missing</dt>
                      <dd>
                        <AnimatedNumber value={stats.missing} label="Missing cells" />
                      </dd>
                    </div>
                    {numeric ? (
                      <>
                        <div>
                          <dt>Min</dt>
                          <dd>{statValue(stats.min)}</dd>
                        </div>
                        <div>
                          <dt>Median</dt>
                          <dd>{statValue(stats.median)}</dd>
                        </div>
                        <div>
                          <dt>Max</dt>
                          <dd>{statValue(stats.max)}</dd>
                        </div>
                      </>
                    ) : (
                      <div>
                        <dt>Top share</dt>
                        <dd>{stats.share === undefined ? "—" : `${stats.share.toFixed(1)}%`}</dd>
                      </div>
                    )}
                  </dl>
                </section>
                {spotlight && (
                  <section data-sd-explorer-preview="" aria-label="Record preview">
                    <div>
                      <span data-sd-explorer-heading="">Record preview</span>
                      <span>
                        {selected.length ? "Selected · " : ""}Row {spotlight.id}
                      </span>
                    </div>
                    <RecordFields columns={data.columns} fields={spotlight.fields} />
                  </section>
                )}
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
