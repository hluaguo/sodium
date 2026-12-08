import { For } from "solid-js"
import { Meter, MeterLabel, MeterTrack } from "./meter"
import "./context-usage-meter.css"

export type ContextSegment = { label: string; tokens: number }
export type ContextUsageMeterProps = { segments: ContextSegment[]; capacity: number; label?: string }
const count = (value: number) =>
  new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(value)
export function ContextUsageMeter(props: ContextUsageMeterProps) {
  const capacity = () => Math.max(1, props.capacity)
  const total = () => props.segments.reduce((sum, item) => sum + Math.max(0, item.tokens), 0)
  const percentage = () => Math.round((total() / capacity()) * 100)
  return (
    <div data-slot="context-usage-meter" data-warning={percentage() >= 90 ? "" : undefined}>
      <Meter
        value={Math.min(total(), capacity())}
        max={capacity()}
        aria-valuetext={`${count(total())} of ${count(capacity())} tokens`}
      >
        <MeterLabel>{props.label ?? "Context usage"}</MeterLabel>
        <span data-sd-context-total="">
          {count(total())} / {count(capacity())}
        </span>
        <MeterTrack>
          <For each={props.segments}>
            {(segment) => (
              <span
                data-sd-context-segment=""
                aria-hidden="true"
                style={{ "--sd-context-size": (Math.max(0, segment.tokens) / capacity()) * 100 + "%" }}
              />
            )}
          </For>
        </MeterTrack>
      </Meter>
      <div data-sd-context-legend="">
        <For each={props.segments}>
          {(segment) => (
            <span data-sd-context-key="">
              <i aria-hidden="true" />
              {segment.label} <span>{count(segment.tokens)}</span>
            </span>
          )}
        </For>
      </div>
      <span data-sd-context-remaining="">
        {percentage() >= 100 ? "Limit reached" : `${count(Math.max(0, capacity() - total()))} tokens available`}
      </span>
    </div>
  )
}
