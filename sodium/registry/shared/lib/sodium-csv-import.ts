import { detectDelimiter, parseCsv, type CsvDelimiter } from "@/lib/sodium-csv"

export type CsvDataset = {
  name: string
  columns: readonly string[]
  rows: readonly (readonly string[])[]
}
export type CsvImportProps = {
  title?: string
  defaultValue?: string
  defaultName?: string
  defaultDelimiter?: CsvDelimiter
  defaultHeader?: boolean
  onImport: (data: CsvDataset) => void | Promise<void>
}

export const csvLimits = { bytes: 2_000_000, rows: 20_000, columns: 64, cells: 200_000 }
export const separators = [
  { value: "auto", label: "Auto", delimiter: undefined },
  { value: "comma", label: "Comma", delimiter: "," },
  { value: "tab", label: "Tab", delimiter: "\t" },
  { value: "semicolon", label: "Semicolon", delimiter: ";" },
] as const

export const separatorKey = (delimiter?: CsvDelimiter) =>
  separators.find((item) => item.delimiter === delimiter)?.value ?? "auto"

export function readDataset(text: string, name: string, header: boolean, separator: string) {
  if (!text.trim()) return {}
  if (text.length > csvLimits.bytes || new TextEncoder().encode(text).length > csvLimits.bytes)
    return { error: "Choose a file or paste text up to 2 MB." }
  const delimiter = separators.find((item) => item.value === separator)?.delimiter ?? detectDelimiter(text)
  try {
    const rows = parseCsv(text, {
      delimiter,
      maxColumns: csvLimits.columns,
      maxRows: csvLimits.rows + Number(header),
      maxCells: csvLimits.cells,
    })
    if (!rows.length || (header && rows.length === 1)) return { error: "Add a data row or turn off the header." }
    const count = rows[0].length
    const mismatch = rows.findIndex((row) => row.length !== count)
    if (mismatch !== -1) {
      const found = rows[mismatch].length
      return {
        error: `Row ${mismatch + 1} has ${found} ${found === 1 ? "field" : "fields"}. Expected ${count}. Check the separator or edit the text.`,
      }
    }
    const source = header ? rows.shift()! : rows[0]
    const used = new Set<string>()
    let renamed = 0
    const columns = source.map((field, index) => {
      const base = (header && field.trim()) || "Column " + (index + 1)
      let label = base
      let suffix = 1
      while (used.has(label)) label = base + " (" + ++suffix + ")"
      used.add(label)
      if (header && label !== field) renamed++
      return label
    })
    const dataset: CsvDataset = { name: name.trim() || "Untitled", columns, rows }
    const separatorLabel = separators.find((item) => item.delimiter === delimiter)!.label
    return { dataset, separatorLabel, renamed }
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Check the format of your data." }
  }
}

export function datasetSize(data: CsvDataset) {
  const rows = data.rows.length
  const columns = data.columns.length
  return `${rows.toLocaleString("en-US")} ${rows === 1 ? "row" : "rows"} · ${columns} ${columns === 1 ? "column" : "columns"}`
}
