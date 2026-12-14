import { createEffect, createMemo, createSignal, For, onSettled, Show } from "solid-js"
import {
  comparisonFirst,
  comparisonReading,
  comparisonMove,
  comparisonSame,
  comparisonValid,
  measureComparisonFocus,
  type ComparisonSelection,
  type ComparisonTableProps,
} from "@/lib/sodium-comparison-table"
import { hoverCollection } from "@/lib/sodium-hover-collection"
import { CopyButton } from "./copy-button"
import { Toggle } from "./toggle"
import "./comparison-table.css"

export type {
  ComparisonColumn,
  ComparisonRow,
  ComparisonSelection,
  ComparisonTableProps,
} from "@/lib/sodium-comparison-table"

export function ComparisonTable(props: ComparisonTableProps) {
  const [internal, setInternal] = createSignal<ComparisonSelection | null>()
  const [hovered, setHovered] = createSignal<ComparisonSelection>()
  const [focused, setFocused] = createSignal<ComparisonSelection>()
  const [roving, setRoving] = createSignal<ComparisonSelection>()
  const [stage, setStage] = createSignal<HTMLDivElement>()
  const [frame, setFrame] = createSignal<ReturnType<typeof measureComparisonFocus>>()
  let container!: HTMLDivElement
  onSettled(() => {
    setStage(container)
  })
  const selected = createMemo(() =>
    comparisonValid(
      props,
      props.value !== undefined ? props.value : internal() === undefined ? props.defaultValue : internal(),
    ),
  )
  const active = createMemo(
    () => comparisonValid(props, hovered() ?? focused()) ?? selected() ?? comparisonFirst(props),
  )
  const tabStop = createMemo(() => comparisonValid(props, roving()) ?? selected() ?? comparisonFirst(props))
  const detailRow = createMemo(() => props.rows.find((row) => row.id === selected()?.row))
  const detailColumn = createMemo(() => props.columns.find((column) => column.id === selected()?.column))
  const reading = createMemo(() => comparisonReading(detailRow(), detailColumn()))

  createEffect(
    () => [stage(), active(), props.rows, props.columns] as const,
    ([el]) => {
      const target = el?.querySelector<HTMLElement>("[data-sd-comparison-active]")
      if (!el || !target) {
        setFrame(undefined)
        return
      }
      const measure = () => setFrame(measureComparisonFocus(el, target))
      measure()
      const observer = new ResizeObserver(measure)
      observer.observe(el)
      observer.observe(target)
      return () => observer.disconnect()
    },
  )
  function select(selection: ComparisonSelection | null) {
    if (props.value === undefined) setInternal(selection)
    props.onValueChange?.(selection)
  }
  return (
    <section data-slot="comparison-table" data-sodium-block="" aria-label={props.title ?? "Comparison"}>
      <div data-sd-comparison-scroll="">
        <div data-sd-comparison-stage="" style={{ "--sd-comparison-columns": props.columns.length }} ref={container}>
          <Show when={frame()}>
            {(box) => (
              <>
                <span data-slot="comparison-table-row-band" aria-hidden="true" style={{ transform: box().row }} />
                <span data-slot="comparison-table-column-band" aria-hidden="true" style={{ transform: box().column }} />
              </>
            )}
          </Show>
          <table
            {...hoverCollection((item) =>
              setHovered(item ? { row: item.dataset.row!, column: item.dataset.column! } : undefined),
            )}
          >
            <caption>{props.title ?? "Comparison"}</caption>
            <thead>
              <tr>
                <th scope="col">Metric</th>
                <For each={props.columns} keyed={(column) => column.id}>
                  {(column) => <th scope="col">{column().label}</th>}
                </For>
              </tr>
            </thead>
            <tbody>
              <For each={props.rows} keyed={(row) => row.id}>
                {(row, rowIndex) => (
                  <tr>
                    <th scope="row">
                      {row().label}
                      <Show when={row().unit}>
                        <span data-sd-comparison-unit="">{row().unit}</span>
                      </Show>
                    </th>
                    <For each={props.columns} keyed={(column) => column.id}>
                      {(column, columnIndex) => {
                        const address = () => ({ row: row().id, column: column().id })
                        const metric = () => row().values[column().id] ?? "—"
                        return (
                          <td data-sd-hover-item="" data-row={row().id} data-column={column().id}>
                            <Toggle
                              size="sm"
                              data-sd-comparison-cell=""
                              data-row-index={rowIndex()}
                              data-column-index={columnIndex()}
                              data-sd-comparison-active={comparisonSame(active(), address()) ? "" : undefined}
                              aria-label={`${row().label}, ${column().label}: ${metric()}${row().unit ? " " + row().unit : ""}`}
                              pressed={comparisonSame(selected(), address())}
                              tabindex={comparisonSame(tabStop(), address()) ? 0 : -1}
                              onFocus={() => {
                                setHovered(undefined)
                                setFocused(address())
                                setRoving(address())
                              }}
                              onBlur={() => setFocused(undefined)}
                              onKeyDown={(event) => comparisonMove(event, event.currentTarget)}
                              onPressedChange={(pressed) => select(pressed ? address() : null)}
                            >
                              <span data-sd-comparison-value="">{metric()}</span>
                            </Toggle>
                          </td>
                        )
                      }}
                    </For>
                  </tr>
                )}
              </For>
            </tbody>
          </table>
          <Show when={reading()} keyed>
            {(value) => <CopyButton text={value} label="Copy pinned value" variant="ghost" size="icon" />}
          </Show>
        </div>
      </div>
      <div
        data-sd-comparison-detail=""
        data-empty={!props.rows.length || !props.columns.length ? "" : undefined}
        aria-live="polite"
        aria-atomic="true"
      >
        <Show
          when={detailRow() && detailColumn()}
          fallback={
            <span>
              {props.rows.length && props.columns.length ? "Select a value to pin it." : "No metrics to compare."}
            </span>
          }
        >
          <strong>
            {detailRow()!.label} · {detailColumn()!.label}
          </strong>
          <span>{reading() ?? "—"}</span>
        </Show>
      </div>
    </section>
  )
}
