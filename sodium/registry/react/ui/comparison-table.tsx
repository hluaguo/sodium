"use client"
import { useLayoutEffect, useRef, useState, type CSSProperties } from "react"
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
  const [internal, setInternal] = useState<ComparisonSelection | null>()
  const [hovered, setHovered] = useState<ComparisonSelection>()
  const [focused, setFocused] = useState<ComparisonSelection>()
  const [roving, setRoving] = useState<ComparisonSelection>()
  const [frame, setFrame] = useState<ReturnType<typeof measureComparisonFocus>>()
  const stage = useRef<HTMLDivElement>(null)
  const selected = comparisonValid(
    props,
    props.value !== undefined ? props.value : internal === undefined ? props.defaultValue : internal,
  )
  const active = comparisonValid(props, hovered ?? focused) ?? selected ?? comparisonFirst(props)
  const tabStop = comparisonValid(props, roving) ?? selected ?? comparisonFirst(props)
  const detailRow = props.rows.find((row) => row.id === selected?.row)
  const detailColumn = props.columns.find((column) => column.id === selected?.column)
  const reading = comparisonReading(detailRow, detailColumn)
  const activeRow = active?.row
  const activeColumn = active?.column

  useLayoutEffect(() => {
    const el = stage.current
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
  }, [activeRow, activeColumn, props.rows, props.columns])

  function select(selection: ComparisonSelection | null) {
    if (props.value === undefined) setInternal(selection)
    props.onValueChange?.(selection)
  }
  return (
    <section data-slot="comparison-table" data-sodium-block="" aria-label={props.title ?? "Comparison"}>
      <div data-sd-comparison-scroll="">
        <div
          data-sd-comparison-stage=""
          style={{ "--sd-comparison-columns": props.columns.length } as CSSProperties}
          ref={stage}
        >
          {frame && (
            <>
              <span data-slot="comparison-table-row-band" aria-hidden="true" style={{ transform: frame.row }} />
              <span data-slot="comparison-table-column-band" aria-hidden="true" style={{ transform: frame.column }} />
            </>
          )}
          <table
            {...hoverCollection((item) =>
              setHovered(item ? { row: item.dataset.row!, column: item.dataset.column! } : undefined),
            )}
          >
            <caption>{props.title ?? "Comparison"}</caption>
            <thead>
              <tr>
                <th scope="col">Metric</th>
                {props.columns.map((column) => (
                  <th scope="col" key={column.id}>
                    {column.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {props.rows.map((row, rowIndex) => (
                <tr key={row.id}>
                  <th scope="row">
                    {row.label}
                    {row.unit && <span data-sd-comparison-unit="">{row.unit}</span>}
                  </th>
                  {props.columns.map((column, columnIndex) => {
                    const address = { row: row.id, column: column.id }
                    const metric = row.values[column.id] ?? "—"
                    return (
                      <td key={column.id} data-sd-hover-item="" data-row={row.id} data-column={column.id}>
                        <Toggle
                          size="sm"
                          data-sd-comparison-cell=""
                          data-row-index={rowIndex}
                          data-column-index={columnIndex}
                          data-sd-comparison-active={comparisonSame(active, address) ? "" : undefined}
                          aria-label={`${row.label}, ${column.label}: ${metric}${row.unit ? " " + row.unit : ""}`}
                          pressed={comparisonSame(selected, address)}
                          tabIndex={comparisonSame(tabStop, address) ? 0 : -1}
                          onFocus={() => {
                            setHovered(undefined)
                            setFocused(address)
                            setRoving(address)
                          }}
                          onBlur={() => setFocused(undefined)}
                          onKeyDown={(event) => comparisonMove(event.nativeEvent, event.currentTarget)}
                          onPressedChange={(pressed) => select(pressed ? address : null)}
                        >
                          <span data-sd-comparison-value="">{metric}</span>
                        </Toggle>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          {reading ? (
            <CopyButton key={reading} text={reading} label="Copy pinned value" variant="ghost" size="icon" />
          ) : null}
        </div>
      </div>
      <div
        data-sd-comparison-detail=""
        data-empty={!props.rows.length || !props.columns.length ? "" : undefined}
        aria-live="polite"
        aria-atomic="true"
      >
        {detailRow && detailColumn ? (
          <>
            <strong>
              {detailRow.label} · {detailColumn.label}
            </strong>
            <span>{reading ?? "—"}</span>
          </>
        ) : (
          <span>
            {props.rows.length && props.columns.length ? "Select a value to pin it." : "No metrics to compare."}
          </span>
        )}
      </div>
    </section>
  )
}
