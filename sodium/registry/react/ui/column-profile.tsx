"use client"
import { useMemo, useState } from "react"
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
  const summary = useMemo(
    () => summarizeColumn(props.values, { categorical: props.categorical, limit: props.limit }),
    [props.values, props.categorical, props.limit],
  )
  const ranges = useMemo(() => summary.numbers && profileRanges(summary.numbers), [summary.numbers])
  const [chosen, setChosen] = useState<{ index: number; ranges: ReturnType<typeof profileRanges> }>()
  const index = chosen && chosen.ranges === ranges ? chosen.index : (ranges?.initial ?? 0)
  const bin = ranges?.bins[index]

  return (
    <section data-slot="column-profile" data-sodium-block="" aria-label={props.title}>
      <h2 data-slot="column-profile-title">{props.title}</h2>
      <dl data-slot="column-profile-summary">
        <div>
          <dt>Filled</dt>
          <dd>{profileNumber(summary.populated)}</dd>
        </div>
        <div>
          <dt>Distinct</dt>
          <dd>{profileNumber(summary.distinct)}</dd>
        </div>
        <div>
          <dt>Empty</dt>
          <dd>{profileNumber(summary.missing)}</dd>
        </div>
      </dl>
      {summary.numbers ? (
        <>
          <div data-slot="column-profile-median">
            Median <strong>{profileNumber(summary.numbers.percentile(50)!)}</strong>
          </div>
          <Histogram
            label={props.title + " range"}
            samples={summary.numbers}
            bins={profileBins}
            marker={summary.numbers.percentile(50)}
            value={index}
            onValueChange={(next) => setChosen({ index: next, ranges: ranges! })}
          />
        </>
      ) : summary.frequent.length ? (
        <ol data-slot="column-profile-values" aria-label="Most frequent values">
          {summary.frequent.map((entry) => {
            const content = (
              <>
                <span
                  data-sd-column-fill=""
                  aria-hidden="true"
                  style={{ transform: `scaleX(${entry.count / summary.populated})` }}
                />
                <span data-sd-column-value="">{entry.value}</span>
                <span data-sd-column-count="">{profileNumber(entry.count)}</span>
              </>
            )
            return (
              <li key={entry.value}>
                {props.onFilterChange ? (
                  <Toggle
                    data-sd-column-bar=""
                    aria-label={"Filter by " + entry.value}
                    pressed={props.filter?.kind === "value" && props.filter.value === entry.value}
                    onPressedChange={(pressed) =>
                      props.onFilterChange?.(pressed ? { kind: "value", value: entry.value } : null)
                    }
                  >
                    {content}
                  </Toggle>
                ) : (
                  <div data-sd-column-bar="">{content}</div>
                )}
              </li>
            )
          })}
        </ol>
      ) : (
        <span data-sd-column-empty="">No filled cells</span>
      )}
      {props.onFilterChange && (bin || summary.missing > 0) && (
        <div data-slot="column-profile-filters">
          {bin && (
            <Toggle
              variant="outline"
              size="sm"
              disabled={!bin.count}
              pressed={rangeSelected(props.filter, bin)}
              onPressedChange={(pressed) => props.onFilterChange?.(pressed ? rangeFilter(bin) : null)}
            >
              Filter range
            </Toggle>
          )}
          {summary.missing > 0 && (
            <Toggle
              variant="outline"
              size="sm"
              pressed={props.filter?.kind === "empty"}
              onPressedChange={(pressed) => props.onFilterChange?.(pressed ? { kind: "empty" } : null)}
            >
              Only empty
            </Toggle>
          )}
        </div>
      )}
    </section>
  )
}
