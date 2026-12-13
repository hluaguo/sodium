"use client"
import { DataTable, type TableColumn } from "@/components/ui/data-table"

const pages = [
  { route: "/docs", views: 12340, time: 48 },
  { route: "/pricing", views: 3812, time: 56 },
  { route: "/blog", views: 9241, time: 31 },
  { route: "/about", views: 2014, time: 52 },
  { route: "/changelog", views: 2840, time: 44 },
  { route: "/guides", views: 4712, time: 69 },
  { route: "/careers", views: 874, time: 41 },
  { route: "/contact", views: 1472, time: 50 },
]
const columns: TableColumn<(typeof pages)[number]>[] = [
  { id: "route", label: "Page", value: (row) => row.route },
  { id: "views", label: "Views", value: (row) => row.views, align: "end" },
  { id: "time", label: "P95", value: (row) => row.time, align: "end" },
]
const numbers = new Intl.NumberFormat("en-US")

export function Example(props: { selectable?: boolean; density?: "compact" | "regular" } = {}) {
  return (
    <div style={{ width: "min(100%, 32rem)", minWidth: "0" }}>
      <DataTable
        label="Page traffic"
        rows={pages}
        columns={columns}
        density={props.density}
        selectable={props.selectable ?? true}
        pageSize={4}
        rowId={(row) => row.route}
        renderCell={(row, column) =>
          column.id === "views" ? numbers.format(row.views) : column.id === "time" ? row.time + " ms" : row.route
        }
      />
    </div>
  )
}
