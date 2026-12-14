import { createMemo, createSignal, For, Show } from "solid-js"
import { summarizeColumn } from "@/lib/sodium-column-summary"
import {
  profileBins,
  profileNumber,
  profileRanges,
  rangeFilter,
  rangeSelected,
  type ColumnProfileProps,
} from "@/lib/sodium-column-profile"
import { Histogram } from "./histogram"
import { Toggle } from "./toggle"
import "./column-profile.css"

export type { ColumnProfileProps } from "@/lib/sodium-column-profile"
export type { ColumnFilter, ColumnValue } from "@/lib/sodium-column-summary"

export function ColumnProfile(props: ColumnProfileProps) {
  const summary = createMemo(() =>
    summarizeColumn(props.values, { categorical: props.categorical, limit: props.limit }),
  )
  const ranges = createMemo(() => {
    const numbers = summary().numbers
    return numbers && profileRanges(numbers)
  })
  const [chosen, setChosen] = createSignal<{ index: number; ranges: ReturnType<typeof profileRanges> }>()
  const index = () => {
    const current = chosen()
    return current && current.ranges === ranges() ? current.index : (ranges()?.initial ?? 0)
  }
  const bin = () => ranges()?.bins[index()]

  return (
    <section data-slot="column-profile" data-sodium-block="" aria-label={props.title}>
      <h2 data-slot="column-profile-title">{props.title}</h2>
      <dl data-slot="column-profile-summary">
        <div>
          <dt>Filled</dt>
          <dd>{profileNumber(summary().populated)}</dd>
        </div>
        <div>
          <dt>Distinct</dt>
          <dd>{profileNumber(summary().distinct)}</dd>
        </div>
        <div>
          <dt>Empty</dt>
          <dd>{profileNumber(summary().missing)}</dd>
        </div>
      </dl>
      <Show
        when={summary().numbers}
        fallback={
          <Show when={summary().frequent.length} fallback={<span data-sd-column-empty="">No filled cells</span>}>
            <ol data-slot="column-profile-values" aria-label="Most frequent values">
              <For each={summary().frequent} keyed={(entry) => entry.value}>
                {(entry) => {
                  const content = () => (
                    <>
                      <span
                        data-sd-column-fill=""
                        aria-hidden="true"
                        style={{ transform: `scaleX(${entry().count / summary().populated})` }}
                      />
                      <span data-sd-column-value="">{entry().value}</span>
                      <span data-sd-column-count="">{profileNumber(entry().count)}</span>
                    </>
                  )
                  return (
                    <li>
                      <Show when={props.onFilterChange} fallback={<div data-sd-column-bar="">{content()}</div>}>
                        <Toggle
                          data-sd-column-bar=""
                          aria-label={"Filter by " + entry().value}
                          pressed={props.filter?.kind === "value" && props.filter.value === entry().value}
                          onPressedChange={(pressed) =>
                            props.onFilterChange?.(pressed ? { kind: "value", value: entry().value } : null)
                          }
                        >
                          {content()}
                        </Toggle>
                      </Show>
                    </li>
                  )
                }}
              </For>
            </ol>
          </Show>
        }
      >
        {(numbers) => (
          <>
            <div data-slot="column-profile-median">
              Median <strong>{profileNumber(numbers().percentile(50)!)}</strong>
            </div>
            <Histogram
              label={props.title + " range"}
              samples={numbers()}
              bins={profileBins}
              marker={numbers().percentile(50)}
              value={index()}
              onValueChange={(next) => setChosen({ index: next, ranges: ranges()! })}
            />
          </>
        )}
      </Show>
      <Show when={props.onFilterChange && (bin() || summary().missing)}>
        <div data-slot="column-profile-filters">
          <Show when={bin()}>
            {(current) => (
              <Toggle
                variant="outline"
                size="sm"
                disabled={!current().count}
                pressed={rangeSelected(props.filter, current())}
                onPressedChange={(pressed) => props.onFilterChange?.(pressed ? rangeFilter(current()) : null)}
              >
                Filter range
              </Toggle>
            )}
          </Show>
          <Show when={summary().missing}>
            <Toggle
              variant="outline"
              size="sm"
              pressed={props.filter?.kind === "empty"}
              onPressedChange={(pressed) => props.onFilterChange?.(pressed ? { kind: "empty" } : null)}
            >
              Only empty
            </Toggle>
          </Show>
        </div>
      </Show>
    </section>
  )
}
