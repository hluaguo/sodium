import { filterRows, pageRows, sortRows, type TableColumn } from "@/lib/sodium-table-view"

const rows = [
  { title: "Design notes", views: 43 },
  { title: "Design tokens", views: 120 },
  { title: "Getting started", views: 78 },
]
const columns: TableColumn<(typeof rows)[number]>[] = [
  { id: "title", label: "Page", value: (row) => row.title },
  { id: "views", label: "Views", value: (row) => row.views },
]

const matches = filterRows(rows, columns, "design")
const ranked = sortRows(matches, columns, { column: "views", direction: "desc" })
export const first = pageRows(ranked, 1, 10)
