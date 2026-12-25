import {
  cellNumber,
  isNumericColumn,
  matchesColumn,
  summarizeColumn,
  type ColumnFilter,
} from "@/lib/sodium-column-summary"
import { profileBins, profileNumber } from "@/lib/sodium-column-profile"
import { toCsv } from "@/lib/sodium-csv"
import type { CsvDataset } from "@/lib/sodium-csv-import"
import { pageRows, sortRows, type TableColumn, type TableSort } from "@/lib/sodium-table-view"

export type DatasetExport = { name: string; csv: string; count: number }
export type DataExplorerProps = {
  headingLevel?: 1 | 2 | 3
  initialData?: CsvDataset
  defaultColumn?: string
  pageSize?: number
  onImport?: (dataset: CsvDataset) => void | Promise<void>
  onExport?: (file: DatasetExport) => void | Promise<void>
}

type RecordRow = { id: string; fields: readonly string[]; search: string }
type Sheet = ReturnType<typeof indexSheet>

export function indexSheet(data: CsvDataset, preferred?: string) {
  const rows: RecordRow[] = data.rows.map((fields, index) => ({
    id: String(index + 1),
    fields,
    search: fields.join(" ").toLowerCase(),
  }))
  const columns: TableColumn<RecordRow>[] = data.columns.map((label, index) => {
    const numeric = isNumericColumn(data.rows.map((row) => row[index]))
    return {
      id: String(index),
      label,
      align: numeric ? "end" : "start",
      value: (row) => (numeric ? cellNumber(row.fields[index]) : row.fields[index]?.trim()),
    }
  })
  const items = columns.map(({ id, label }) => ({ value: id, label }))
  const initial =
    columns.find((column) => column.label === preferred) ??
    columns.find((column) => column.align === "end") ??
    columns[0]
  const numeric = columns.filter((column) => column.align === "end").length
  return { rows, columns, items, numeric, initial: Number(initial?.id ?? 0) }
}

export function searchSheet(sheet: Sheet, query: string) {
  const words = query.toLowerCase().trim().split(/\s+/)
  return words[0] ? sheet.rows.filter((row) => words.every((word) => row.search.includes(word))) : sheet.rows
}

export function matchSheet(rows: RecordRow[], column: number, filter: ColumnFilter | null) {
  return filter ? rows.filter((row) => matchesColumn(row.fields[column], filter)) : rows
}

export function sheetCoverage(rows: RecordRow[], columnCount: number, total: number) {
  const filled = Array<number>(columnCount).fill(0)
  const groups = Math.min(total, 49)
  const density = Array<number>(groups).fill(0)
  let populated = 0
  for (const row of rows) {
    density[Math.floor(((Number(row.id) - 1) * groups) / total)]++
    for (let i = 0; i < columnCount; i++) {
      if (row.fields[i]?.trim()) {
        filled[i]++
        populated++
      }
    }
  }
  const cells = rows.length * columnCount
  return {
    cells,
    populated,
    density: density.map(
      (count, i) => count / (Math.ceil(((i + 1) * total) / groups) - Math.ceil((i * total) / groups)),
    ),
    percent: cells ? (100 * populated) / cells : undefined,
    ratios: filled.map((count) => (rows.length ? count / rows.length : 0)),
  }
}

const largeNumber = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 })

export function statValue(value?: number) {
  if (value === undefined) return "—"
  return Math.abs(value) >= 1e6 && Math.abs(value) < 1e12 ? largeNumber.format(value) : profileNumber(value)
}

export function fieldStats(rows: RecordRow[], column: number, numeric: boolean) {
  const values = rows.map((row) => row.fields[column])
  const { distinct, missing, populated, numbers, frequent } = summarizeColumn(values, { categorical: !numeric })
  const mean = numbers ? values.reduce((sum, value) => sum + (cellNumber(value) ?? 0), 0) / populated : undefined
  const counts = numbers ? numbers.bins(profileBins).map((bin) => bin.count) : frequent.map((item) => item.count)
  const peak = Math.max(1, ...counts)
  return {
    distinct,
    missing,
    min: numbers?.min,
    median: numbers?.percentile(50),
    max: numbers?.max,
    mean: mean && (Math.abs(mean) < 0.01 || Math.abs(mean) >= 1e5) ? statValue(mean) : mean,
    top: frequent[0]?.value,
    share: populated && frequent.length ? (100 * frequent[0].count) / populated : undefined,
    bars: counts.map((count) => count / peak),
  }
}

export function spotlightRow(
  rows: RecordRow[],
  columns: Sheet["columns"],
  sort: TableSort | null,
  page: number,
  pageSize: number,
  selected: readonly string[],
) {
  const last = selected.at(-1)
  if (last) return rows.find((row) => row.id === last)
  return pageRows(sortRows(rows, columns, sort), page, pageSize).rows[0]
}

export function trackExplorerMetric(
  event: Pick<PointerEvent, "pointerType" | "clientX" | "clientY"> & { currentTarget: HTMLElement },
) {
  const card = event.currentTarget
  if (
    event.pointerType === "touch" ||
    card.ownerDocument.defaultView?.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return
  const rect = card.getBoundingClientRect()
  const axis = (offset: number, size: number) => String(Math.max(-1, Math.min(1, (offset * 2) / Math.max(1, size) - 1)))
  card.style.setProperty("--_explorer-x", axis(event.clientX - rect.left, rect.width))
  card.style.setProperty("--_explorer-y", axis(event.clientY - rect.top, rect.height))
}

export function revealColumn(root: HTMLElement | undefined | null, column: number) {
  const chip = root?.querySelectorAll<HTMLElement>("[data-sd-explorer-schema] > button")[column]
  const heading = root?.querySelectorAll<HTMLElement>("thead th:not([data-sd-table-check])")[column]
  for (const item of [chip, heading]) {
    const strip = item?.closest<HTMLElement>("[data-sd-explorer-schema], [data-slot='data-table-scroll']")
    if (!item || !strip || strip.scrollWidth <= strip.clientWidth) continue
    const [edge, peek] =
      getComputedStyle(strip).direction === "rtl" ? (["left", -24] as const) : (["right", 24] as const)
    strip.scrollLeft += item.getBoundingClientRect()[edge] - strip.getBoundingClientRect()[edge] + peek
  }
}

export function exportSheet(
  data: CsvDataset,
  columns: Sheet["columns"],
  rows: RecordRow[],
  sort: TableSort | null,
  selected: readonly string[],
): DatasetExport {
  const ids = new Set(selected)
  const subset = ids.size ? rows.filter((row) => ids.has(row.id)) : rows
  const ordered = sortRows(subset, columns, sort)
  const name =
    data.name
      .replace(/\.(csv|tsv|txt)$/i, "")
      .replaceAll(/[\\/:*?"<>|]/g, "-")
      .slice(0, 100) || "data"
  const csv = toCsv([data.columns, ...ordered.map((row) => row.fields)], { escapeFormulas: true })
  return { name: name + "-export.csv", csv, count: ordered.length }
}
