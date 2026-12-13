import { createMemo, createSignal, For, Show } from "solid-js"
import type { JSX } from "@solidjs/web"
import { columnOrder, pageSelection, updateSelection, type TableOptions } from "@/lib/sodium-data-table"
import { nextTableSort, pageRows, sortRows, type TableSort } from "@/lib/sodium-table-view"
import { Button } from "./button"
import { Checkbox } from "./checkbox"
import { Pagination } from "./pagination"
import "./data-table.css"

export type { TableColumn, TableSort, TableValue } from "@/lib/sodium-table-view"
export type DataTableProps<T> = TableOptions<T, JSX.Element>

export function DataTable<T>(props: DataTableProps<T>) {
  const [localSort, setSort] = createSignal<TableSort | null>(() => props.defaultSort ?? null)
  const [localPage, setPage] = createSignal(() => props.defaultPage ?? 1)
  const [localSelection, setSelection] = createSignal<readonly string[]>(() => props.defaultSelected ?? [])
  const sort = () => (props.sort === undefined ? localSort() : props.sort)
  const sorted = createMemo(() => sortRows(props.rows, props.columns, sort()))
  const page = createMemo(() => pageRows(sorted(), props.page ?? localPage(), props.pageSize))
  const ids = createMemo(() => page().rows.map(props.rowId))
  const selected = createMemo(() => new Set(props.selected ?? localSelection()))
  const readOnly = () => props.selected !== undefined && !props.onSelectionChange

  function choosePage(next: number) {
    if (props.page === undefined) setPage(next)
    if (next !== page().page) props.onPageChange?.(next)
  }
  function chooseSort(id: string) {
    const next = nextTableSort(sort(), id)
    if (props.sort === undefined) setSort(next)
    props.onSortChange?.(next)
    choosePage(1)
  }
  function changeSelection(keys: string[], checked: boolean) {
    const next = updateSelection(selected(), keys, checked)
    if (props.selected === undefined) setSelection(next)
    props.onSelectionChange?.(next)
  }

  return (
    <div data-slot="data-table" data-density={props.density ?? "regular"}>
      <div data-slot="data-table-scroll" role="region" aria-label={props.label + " rows"} tabindex={0}>
        <table aria-label={props.label}>
          <thead>
            <tr>
              <Show when={props.selectable}>
                <th data-sd-table-check="" scope="col">
                  <Checkbox
                    aria-label="Select page"
                    checked={pageSelection(ids(), selected())}
                    disabled={!ids().length || readOnly()}
                    onCheckedChange={(value) => changeSelection(ids(), value === true)}
                  />
                </th>
              </Show>
              <For each={props.columns}>
                {(column) => (
                  <th scope="col" data-align={column.align} aria-sort={columnOrder(column.id, sort())}>
                    <Show
                      when={column.sortable !== false && (props.sort === undefined || props.onSortChange)}
                      fallback={column.label}
                    >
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
                          stroke-width="1.5"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          aria-hidden="true"
                        >
                          <path data-sd-up="" d="M5 6l3-3 3 3" />
                          <path data-sd-down="" d="M5 10l3 3 3-3" />
                        </svg>
                      </Button>
                    </Show>
                  </th>
                )}
              </For>
            </tr>
          </thead>
          <tbody>
            <For
              each={page().rows}
              keyed={props.rowId}
              fallback={
                <tr>
                  <td data-sd-table-empty="" colspan={props.columns.length + Number(!!props.selectable)}>
                    {props.emptyMessage ?? "No rows"}
                  </td>
                </tr>
              }
            >
              {(row) => (
                <tr
                  data-slot="data-table-row"
                  data-selected={props.selectable && selected().has(props.rowId(row())) ? "" : undefined}
                >
                  <Show when={props.selectable}>
                    <td data-sd-table-check="">
                      <Checkbox
                        aria-label={"Select " + (props.rowLabel?.(row()) ?? props.rowId(row()))}
                        checked={selected().has(props.rowId(row()))}
                        disabled={readOnly()}
                        onCheckedChange={(value) => changeSelection([props.rowId(row())], value === true)}
                      />
                    </td>
                  </Show>
                  <For each={props.columns}>
                    {(column) => (
                      <td data-align={column.align}>
                        {props.renderCell ? props.renderCell(row(), column) : (column.value(row()) ?? "—")}
                      </td>
                    )}
                  </For>
                </tr>
              )}
            </For>
          </tbody>
        </table>
      </div>
      <div data-slot="data-table-footer">
        <span role="status" aria-atomic="true">
          {props.rows.length ? `${page().start}–${page().end} of ${props.rows.length}` : "0 rows"}
          {props.selectable && selected().size ? ` · ${selected().size} selected` : ""}
        </span>
        <Show when={page().pages > 1 && (props.page === undefined || props.onPageChange)}>
          <Pagination
            aria-label={props.label + " pages"}
            total={props.rows.length}
            pageSize={page().pageSize}
            page={page().page}
            onPageChange={choosePage}
            compact
          />
        </Show>
      </div>
    </div>
  )
}
