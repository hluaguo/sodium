export type TableValue = string | number | null | undefined
export type TableColumn<T> = {
  id: string
  label: string
  value: (row: T) => TableValue
  align?: "start" | "end"
  sortable?: boolean
}
export type TableSort = { column: string; direction: "asc" | "desc" }

const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" })
const empty = (value: TableValue) =>
  value == null || value === "" || (typeof value === "number" && !Number.isFinite(value))

export function filterRows<T>(rows: readonly T[], columns: readonly TableColumn<T>[], query: string) {
  const words = query.toLowerCase().trim().split(/\s+/)
  if (!words[0]) return rows
  return rows.filter((row) => {
    const text = columns
      .map((column) => column.value(row))
      .join(" ")
      .toLowerCase()
    return words.every((word) => text.includes(word))
  })
}

export function sortRows<T>(rows: readonly T[], columns: readonly TableColumn<T>[], sort?: TableSort | null) {
  if (!sort) return rows
  const column = columns.find(({ id }) => id === sort.column)
  if (!column || column.sortable === false) return rows
  const direction = sort.direction === "asc" ? 1 : -1
  return rows
    .map((row) => ({ row, value: column.value(row) }))
    .sort(({ value: a }, { value: b }) => {
      if (empty(a) || empty(b)) return Number(empty(a)) - Number(empty(b))
      if (typeof a === "number" && typeof b === "number") return (a - b) * direction
      if (typeof a !== typeof b) return (typeof a === "number" ? -1 : 1) * direction
      return collator.compare(String(a), String(b)) * direction
    })
    .map(({ row }) => row)
}

export function nextTableSort(sort: TableSort | null | undefined, column: string): TableSort | null {
  if (sort?.column !== column) return { column, direction: "asc" }
  return sort.direction === "asc" ? { column, direction: "desc" } : null
}

export function pageRows<T>(rows: readonly T[], page = 1, pageSize = 10) {
  const size = Number.isFinite(pageSize) ? Math.max(1, Math.floor(pageSize)) : 10
  const pages = Math.max(1, Math.ceil(rows.length / size))
  const current = Number.isFinite(page) ? Math.min(pages, Math.max(1, Math.floor(page))) : 1
  const index = (current - 1) * size
  const end = Math.min(index + size, rows.length)
  return { page: current, pageSize: size, pages, start: rows.length ? index + 1 : 0, end, rows: rows.slice(index, end) }
}
