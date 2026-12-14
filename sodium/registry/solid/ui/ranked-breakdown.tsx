import { createMemo, createSignal, For, onSettled, Show } from "solid-js"
import { observeFilterFlip } from "@/lib/sodium-flip"
import {
  breakdownPage,
  rankBreakdown,
  type BreakdownSort,
  type RankedBreakdownProps,
} from "@/lib/sodium-ranked-breakdown"
import { Button } from "./button"
import { Input, InputClear, InputGroup } from "./input"
import { SegmentedControl, SegmentedControlItem } from "./segmented-control"
import { Sparkline } from "./sparkline"
import { Toggle } from "./toggle"
import "./ranked-breakdown.css"

export type { BreakdownItem, BreakdownSort, RankedBreakdownProps } from "@/lib/sodium-ranked-breakdown"

export function RankedBreakdown(props: RankedBreakdownProps) {
  const [localSort, setLocalSort] = createSignal<BreakdownSort>(() => props.defaultSort ?? "total")
  const [local, setLocal] = createSignal(() => props.defaultValue ?? null)
  const [query, setQuery] = createSignal("")
  const [number, setNumber] = createSignal(1)
  const selected = () => (props.value === undefined ? local() : props.value)
  const data = createMemo(() => rankBreakdown(props.items, props.sort ?? localSort(), props.formatValue))
  const page = createMemo(() => breakdownPage(data(), query(), number(), props.pageSize))
  const pinned = createMemo(() => {
    const id = selected()
    return id !== null && !page().ids.includes(id) ? data().byId.get(id)?.item.label : undefined
  })
  let list!: HTMLOListElement
  onSettled(() => observeFilterFlip(list, '[data-slot="ranked-breakdown-item"]'))
  const choose = (next: string | null) => {
    if (props.value === undefined) setLocal(next)
    props.onValueChange?.(next)
  }
  const sort = (next: BreakdownSort | null) => {
    if (!next || next === data().sort) return
    if (props.sort === undefined) setLocalSort(next)
    props.onSortChange?.(next)
    setNumber(1)
  }
  const filter = (next: string) => {
    setQuery(next)
    setNumber(1)
  }
  return (
    <section data-slot="ranked-breakdown" data-sodium-block="" data-sort={data().sort} aria-label={props.title}>
      <header data-slot="ranked-breakdown-header">
        <h2 data-slot="ranked-breakdown-title">{props.title}</h2>
        <Show when={data().compared && (props.sort === undefined || !!props.onSortChange)}>
          <SegmentedControl<BreakdownSort>
            aria-label={"Rank " + props.title}
            size="sm"
            value={data().sort}
            onValueChange={sort}
          >
            <SegmentedControlItem value="total">Total</SegmentedControlItem>
            <SegmentedControlItem value="change">Change</SegmentedControlItem>
          </SegmentedControl>
        </Show>
      </header>
      <Show when={page().searchable || !!query()}>
        <InputGroup>
          <Input
            size="sm"
            aria-label={"Search " + props.title}
            placeholder={"Search " + props.title.toLowerCase()}
            value={query()}
            onValueChange={filter}
          />
          <InputClear aria-label={"Clear " + props.title + " search"} />
        </InputGroup>
      </Show>
      <Show when={!!pinned() && (props.value === undefined || !!props.onValueChange)}>
        <Button size="sm" variant="secondary" data-sd-breakdown-clear="" onClick={() => choose(null)}>
          Clear {pinned()}
        </Button>
      </Show>
      <ol
        ref={list}
        data-slot="ranked-breakdown-list"
        data-trends={data().hasTrends ? "" : undefined}
        start={page().start}
        aria-label={props.title}
      >
        <For each={page().rows} keyed={(row) => row.id}>
          {(row) => (
            <li data-slot="ranked-breakdown-item">
              <Toggle
                aria-label={props.title + " " + row().item.label}
                aria-description={row().summary}
                title={row().item.label + " · " + row().summary}
                pressed={selected() === row().id}
                disabled={props.value !== undefined && !props.onValueChange}
                onPressedChange={(pressed) => choose(pressed ? row().id : null)}
              >
                <span data-sd-breakdown-bar="">
                  <span data-sd-breakdown-fill="" style={{ transform: "scaleX(" + row().weight + ")" }} />
                  <span data-sd-breakdown-name="">{row().item.label}</span>
                </span>
                <Show when={data().hasTrends}>
                  <span data-sd-breakdown-trend="">
                    <Show when={row().item.history !== undefined}>
                      <Sparkline values={row().item.history!} />
                    </Show>
                  </span>
                </Show>
                <span data-sd-breakdown-value="">{row().formatted}</span>
                <span data-sd-breakdown-share="">{data().sort === "change" ? row().change : row().portion}</span>
              </Toggle>
            </li>
          )}
        </For>
      </ol>
      <Show when={!page().count}>
        <p role="status" data-sd-breakdown-empty="">
          {query().trim() ? "No matches" : (props.emptyLabel ?? "No data")}
        </p>
      </Show>
      <Show when={page().pages > 1}>
        <footer data-slot="ranked-breakdown-footer">
          <span aria-live="polite">
            {page().start}–{page().end} of {page().count}
          </span>
          <Button
            variant="ghost"
            size="sm"
            aria-label={"Previous " + props.title}
            disabled={page().page <= 1}
            onClick={() => setNumber(page().page - 1)}
          >
            Previous
          </Button>
          <Button
            variant="ghost"
            size="sm"
            aria-label={"Next " + props.title}
            disabled={page().page >= page().pages}
            onClick={() => setNumber(page().page + 1)}
          >
            Next
          </Button>
        </footer>
      </Show>
    </section>
  )
}
