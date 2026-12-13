"use client"
import { useMemo, useState, type ReactNode } from "react"
import { columnOrder, pageSelection, updateSelection, type TableOptions } from "@/lib/sodium-data-table"
import { nextTableSort, pageRows, sortRows, type TableSort } from "@/lib/sodium-table-view"
import { Button } from "./button"
import { Checkbox } from "./checkbox"
import { Pagination } from "./pagination"
import "./data-table.css"

export type { TableColumn, TableSort, TableValue } from "@/lib/sodium-table-view"
export type DataTableProps<T> = TableOptions<T, ReactNode>

export function DataTable<T>(props: DataTableProps<T>) {
  const [localSort, setSort] = useState<TableSort | null>(props.defaultSort ?? null)
  const [localPage, setPage] = useState(props.defaultPage ?? 1)
  const [localSelection, setSelection] = useState<readonly string[]>(props.defaultSelected ?? [])
  const sort = props.sort === undefined ? localSort : props.sort
  const sorted = useMemo(() => sortRows(props.rows, props.columns, sort), [props.rows, props.columns, sort])
  const page = pageRows(sorted, props.page ?? localPage, props.pageSize)
  const ids = page.rows.map(props.rowId)
  const selected = useMemo(() => new Set(props.selected ?? localSelection), [props.selected, localSelection])
  const readOnly = props.selected !== undefined && !props.onSelectionChange

  function choosePage(next: number) {
    if (props.page === undefined) setPage(next)
    if (next !== page.page) props.onPageChange?.(next)
  }
  function chooseSort(id: string) {
    const next = nextTableSort(sort, id)
    if (props.sort === undefined) setSort(next)
    props.onSortChange?.(next)
    choosePage(1)
  }
  function changeSelection(keys: string[], checked: boolean) {
    const next = updateSelection(selected, keys, checked)
    if (props.selected === undefined) setSelection(next)
    props.onSelectionChange?.(next)
  }

  return (
    <div data-slot="data-table" data-density={props.density ?? "regular"}>
      <div data-slot="data-table-scroll" role="region" aria-label={props.label + " rows"} tabIndex={0}>
        <table aria-label={props.label}>
          <thead>
            <tr>
              {props.selectable && (
                <th data-sd-table-check="" scope="col">
                  <Checkbox
                    aria-label="Select page"
                    checked={pageSelection(ids, selected)}
                    disabled={!ids.length || readOnly}
                    onCheckedChange={(value) => changeSelection(ids, value === true)}
                  />
                </th>
              )}
              {props.columns.map((column) => (
                <th key={column.id} scope="col" data-align={column.align} aria-sort={columnOrder(column.id, sort)}>
                  {column.sortable !== false && (props.sort === undefined || props.onSortChange) ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={"Sort by " + column.label}
                      onClick={() => chooseSort(column.id)}
                    >
                      <span>{column.label}</span>
                      <svg
                        viewBox="0 0 16 16"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path data-sd-up="" d="M5 6l3-3 3 3" />
                        <path data-sd-down="" d="M5 10l3 3 3-3" />
                      </svg>
                    </Button>
                  ) : (
                    column.label
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {page.rows.length ? (
              page.rows.map((row) => (
                <tr
                  key={props.rowId(row)}
                  data-slot="data-table-row"
                  data-selected={props.selectable && selected.has(props.rowId(row)) ? "" : undefined}
                >
                  {props.selectable && (
                    <td data-sd-table-check="">
                      <Checkbox
                        aria-label={"Select " + (props.rowLabel?.(row) ?? props.rowId(row))}
                        checked={selected.has(props.rowId(row))}
                        disabled={readOnly}
                        onCheckedChange={(value) => changeSelection([props.rowId(row)], value === true)}
                      />
                    </td>
                  )}
                  {props.columns.map((column) => (
                    <td key={column.id} data-align={column.align}>
                      {props.renderCell ? props.renderCell(row, column) : (column.value(row) ?? "—")}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td data-sd-table-empty="" colSpan={props.columns.length + Number(!!props.selectable)}>
                  {props.emptyMessage ?? "No rows"}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div data-slot="data-table-footer">
        <span role="status" aria-atomic="true">
          {props.rows.length ? `${page.start}–${page.end} of ${props.rows.length}` : "0 rows"}
          {props.selectable && selected.size ? ` · ${selected.size} selected` : ""}
        </span>
        {page.pages > 1 && (props.page === undefined || props.onPageChange) && (
          <Pagination
            aria-label={props.label + " pages"}
            total={props.rows.length}
            pageSize={page.pageSize}
            page={page.page}
            onPageChange={choosePage}
            compact
          />
        )}
      </div>
    </div>
  )
}
