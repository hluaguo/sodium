import { cellNumber, isNumericColumn, matchesColumn, type ColumnFilter } from "@/lib/sodium-column-summary"
import { toCsv } from "@/lib/sodium-csv"
import type { CsvDataset } from "@/lib/sodium-csv-import"
import { sortRows, type TableColumn, type TableSort } from "@/lib/sodium-table-view"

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
  return { rows, columns, items, initial: Number(initial?.id ?? 0) }
}

export function searchSheet(sheet: Sheet, query: string) {
  const words = query.toLowerCase().trim().split(/\s+/)
  return words[0] ? sheet.rows.filter((row) => words.every((word) => row.search.includes(word))) : sheet.rows
}

export function matchSheet(rows: RecordRow[], column: number, filter: ColumnFilter | null) {
  return filter ? rows.filter((row) => matchesColumn(row.fields[column], filter)) : rows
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
