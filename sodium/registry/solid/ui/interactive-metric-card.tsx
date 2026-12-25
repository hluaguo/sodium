import { createSignal, Show } from "solid-js"
import { Sparkline } from "./sparkline"
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "./collapsible"
import { AnimatedNumber } from "./animated-number"
import { formatNumber } from "@/lib/sodium-animated-number"
import "./interactive-metric-card.css"

export type InteractiveMetricCardProps = {
  label: string
  value: number
  change?: string
  trend?: "up" | "down" | "neutral"
  series: readonly number[]
  seriesLabel?: string
  labels?: readonly string[]
  detail?: string
  prefix?: string
  suffix?: string
  fractionDigits?: number
  defaultOpen?: boolean
}
export function InteractiveMetricCard(props: InteractiveMetricCardProps) {
  let input!: HTMLInputElement
  const [active, setActive] = createSignal<number>()
  const last = () => props.series.length - 1
  const selected = () => {
    const index = active()
    return index === undefined ? undefined : Math.min(index, last())
  }
  const seriesLabel = () => props.seriesLabel ?? "Recent " + props.label.toLowerCase()
  const inspected = () => selected() ?? last()
  const inspect = (event: PointerEvent & { currentTarget: HTMLDivElement }) => {
    const box = event.currentTarget.getBoundingClientRect()
    const position = Math.floor(((event.clientX - box.left) / box.width) * props.series.length)
    setActive(Math.max(0, Math.min(last(), position)))
  }
  return (
    <div data-slot="interactive-metric-card">
      <div data-sd-metric-top="">
        <span>{props.label}</span>
        <Show
          when={selected() === undefined}
          fallback={<span data-sd-metric-day="">{props.labels?.[selected()!]}</span>}
        >
          <span data-sd-metric-change="" data-trend={props.trend ?? "neutral"}>
            {props.change}
          </span>
        </Show>
      </div>
      <div data-sd-metric-value="">
        <AnimatedNumber
          label={props.label}
          value={selected() === undefined ? props.value : props.series[selected()!]!}
          prefix={props.prefix}
          suffix={props.suffix}
          fractionDigits={props.fractionDigits}
        />
      </div>
      <Show
        when={props.labels}
        fallback={<Sparkline variant="bar" showEnd values={props.series} label={seriesLabel()} />}
      >
        <div data-sd-metric-history="">
          <div
            data-sd-metric-chart=""
            onMouseDown={(event) => event.preventDefault()}
            onPointerMove={(event) => event.pointerType === "mouse" && inspect(event)}
            onPointerDown={(event) => {
              input.focus()
              inspect(event)
            }}
            onPointerLeave={(event) => event.pointerType === "mouse" && setActive(undefined)}
          >
            <Sparkline variant="bar" showEnd values={props.series} active={selected()} />
            <input
              ref={input}
              type="range"
              min="0"
              max={last()}
              value={inspected()}
              aria-label={seriesLabel()}
              aria-valuetext={`${props.labels?.[inspected()]}: ${props.prefix ?? ""}${formatNumber(props.series[inspected()]!, props.fractionDigits)}${props.suffix ?? ""}`}
              onInput={(event) => setActive(Number(event.currentTarget.value))}
              onFocus={() => setActive(inspected())}
              onBlur={() => setActive(undefined)}
            />
          </div>
          <div data-sd-metric-axis="" aria-hidden="true">
            <span>{props.labels?.[0]}</span>
            <span>{props.labels?.[last()]}</span>
          </div>
        </div>
      </Show>
      <Show when={props.detail}>
        <Collapsible defaultOpen={props.defaultOpen}>
          <CollapsibleTrigger aria-label={props.label + " details"}>Details</CollapsibleTrigger>
          <CollapsiblePanel>
            <span>{props.detail}</span>
          </CollapsiblePanel>
        </Collapsible>
      </Show>
    </div>
  )
}
