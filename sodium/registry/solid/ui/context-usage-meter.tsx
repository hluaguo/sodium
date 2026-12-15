import { createMemo, For, Show } from "solid-js"
import { Meter, MeterLabel, MeterTrack } from "./meter"
import {
  contextUsage,
  formatContextTokens as count,
  type ContextSegment,
  type ContextUsage,
} from "@/lib/sodium-context-usage-meter"
import "./context-usage-meter.css"

export type { ContextSegment }
export type ContextUsageMeterProps = {
  segments: readonly ContextSegment[]
  capacity: number
  label?: string
  previousSegments?: readonly ContextSegment[]
}

function ContextBar(props: { usage: ContextUsage; label: string; before?: boolean }) {
  const total = () => (props.before ? props.usage.beforeTotal : props.usage.total)
  return (
    <Meter
      value={Math.min(total(), props.usage.capacity)}
      max={props.usage.capacity}
      aria-valuetext={`${count(total())} of ${count(props.usage.capacity)} tokens`}
    >
      <MeterLabel>{props.label}</MeterLabel>
      <span data-sd-context-total="">
        {count(total())} / {count(props.usage.capacity)}
      </span>
      <MeterTrack>
        <For each={props.usage.rows} keyed={(row) => row.label}>
          {(row, index) => (
            <span
              data-sd-context-segment=""
              data-sd-context-tone={index() % 5}
              aria-hidden="true"
              hidden={(props.before ? row().before : row().value) === 0}
              style={{
                "--sd-context-size": ((props.before ? row().before : row().value) / props.usage.capacity) * 100 + "%",
              }}
            />
          )}
        </For>
      </MeterTrack>
    </Meter>
  )
}

export function ContextUsageMeter(props: ContextUsageMeterProps) {
  const usage = createMemo(() => contextUsage(props.segments, props.capacity, props.previousSegments))
  const comparing = () => props.previousSegments !== undefined
  return (
    <div
      data-slot="context-usage-meter"
      data-warning={usage().total / usage().capacity >= 0.9 ? "" : undefined}
      data-comparison={comparing() ? "" : undefined}
    >
      <Show when={comparing()}>
        <ContextBar usage={usage()} label="Before compaction" before />
      </Show>
      <ContextBar usage={usage()} label={props.label ?? (comparing() ? "After compaction" : "Context usage")} />
      <div
        data-sd-context-legend=""
        role={comparing() ? "table" : undefined}
        aria-label={comparing() ? "Context categories" : undefined}
      >
        <Show when={comparing()}>
          <div data-sd-context-heading="" role="row">
            <span role="columnheader">Category</span>
            <span role="columnheader">Current</span>
            <span role="columnheader">Change</span>
          </div>
        </Show>
        <For each={usage().rows} keyed={(row) => row.label}>
          {(row, index) => (
            <div data-sd-context-key="" data-sd-context-tone={index() % 5} role={comparing() ? "row" : undefined}>
              <i aria-hidden="true" />
              <span data-sd-context-category="" role={comparing() ? "rowheader" : undefined}>
                {row().label}
              </span>
              <span data-sd-context-count="" role={comparing() ? "cell" : undefined}>
                {count(row().value)}
              </span>
              <Show when={comparing()}>
                <span
                  role="cell"
                  aria-label={
                    row().delta === 0
                      ? "No change"
                      : `${count(Math.abs(row().delta))} ${row().delta < 0 ? "fewer" : "more"} tokens`
                  }
                  data-sd-context-delta=""
                  data-direction={row().delta < 0 ? "down" : row().delta > 0 ? "up" : "same"}
                >
                  {row().delta === 0 ? "—" : `${row().delta < 0 ? "−" : "+"}${count(Math.abs(row().delta))}`}
                </span>
              </Show>
            </div>
          )}
        </For>
      </div>
      <div data-sd-context-summary="">
        <span data-sd-context-remaining="">
          {usage().total >= usage().capacity ? "Limit reached" : `${count(usage().remaining)} tokens available`}
        </span>
        <Show when={comparing()}>
          <strong
            data-sd-context-change=""
            data-direction={usage().delta < 0 ? "down" : usage().delta > 0 ? "up" : "same"}
          >
            {usage().delta === 0
              ? "No change"
              : `${count(Math.abs(usage().delta))} tokens ${usage().delta < 0 ? "released" : "added"}`}
          </strong>
        </Show>
      </div>
    </div>
  )
}
