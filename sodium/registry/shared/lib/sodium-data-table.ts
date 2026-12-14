import type { TableColumn, TableSort } from "@/lib/sodium-table-view"

export type TableOptions<T, Content> = {
  label: string
  rows: readonly T[]
  columns: readonly TableColumn<T>[]
  rowId: (row: T) => string
  rowLabel?: (row: T) => string
  renderCell?: (row: T, column: TableColumn<T>) => Content
  density?: "regular" | "compact"
  emptyMessage?: string
  sort?: TableSort | null
  defaultSort?: TableSort
  onSortChange?: (sort: TableSort | null) => void
  pageSize?: number
  page?: number
  defaultPage?: number
  onPageChange?: (page: number) => void
  selectable?: boolean
  selected?: readonly string[]
  defaultSelected?: readonly string[]
  onSelectionChange?: (ids: string[]) => void
}

export function pageSelection(ids: readonly string[], selected: ReadonlySet<string>) {
  if (!ids.length) return false
  if (ids.every((id) => selected.has(id))) return true
  return ids.some((id) => selected.has(id)) ? ("indeterminate" as const) : false
}

export function updateSelection(selected: ReadonlySet<string>, ids: readonly string[], checked: boolean) {
  const next = new Set(selected)
  for (const id of ids) {
    if (checked) next.add(id)
    else next.delete(id)
  }
  return [...next]
}

export function columnOrder(id: string, sort?: TableSort | null) {
  if (!sort || id !== sort.column) return
  return sort.direction === "asc" ? "ascending" : "descending"
}
