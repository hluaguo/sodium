import { createMemo, createSignal, For, Show } from "solid-js"
import { asDistribution } from "@/lib/sodium-distribution"
import {
  distributionChange,
  percentiles,
  type DistributionExplorerProps,
  type Percentile,
} from "@/lib/sodium-distribution-explorer"
import { AnimatedNumber } from "./animated-number"
import { Histogram } from "./histogram"
import { SegmentedControl, SegmentedControlItem } from "./segmented-control"
import "./distribution-explorer.css"

export type { DistributionExplorerProps, Percentile } from "@/lib/sodium-distribution-explorer"

export function DistributionExplorer(props: DistributionExplorerProps) {
  const [local, setLocal] = createSignal<Percentile>(() => props.defaultPercentile ?? 50)
  const percentile = () => props.percentile ?? local()
  const data = createMemo(() => asDistribution(props.samples))
  const baseline = createMemo(() => props.baseline && asDistribution(props.baseline.samples))
  const value = createMemo(() => data().percentile(percentile()))
  const change = createMemo(() => distributionChange(value(), baseline()?.percentile(percentile()), props.better))
  const choose = (next: string | null) => {
    const p = percentiles.find((item) => String(item) === next)
    if (!p || p === percentile()) return
    if (props.percentile === undefined) setLocal(p)
    props.onPercentileChange?.(p)
  }
  return (
    <section data-slot="distribution-explorer" data-sodium-block="" aria-label={props.title}>
      <header data-slot="distribution-explorer-header">
        <h2 data-slot="distribution-explorer-title">{props.title}</h2>
        <Show
          when={props.onPercentileChange || (data().count > 0 && props.percentile === undefined)}
          fallback={<span>P{percentile()}</span>}
        >
          <SegmentedControl size="sm" aria-label="Percentile" value={String(percentile())} onValueChange={choose}>
            <For each={percentiles}>{(p) => <SegmentedControlItem value={String(p)}>P{p}</SegmentedControlItem>}</For>
          </SegmentedControl>
        </Show>
      </header>
      <Show when={value() !== undefined}>
        <div data-slot="distribution-explorer-summary" aria-live="polite" aria-atomic="true">
          <div data-sd-percentile-value="">
            <AnimatedNumber
              value={value()!}
              fractionDigits={props.fractionDigits}
              label={`P${percentile()} ${props.title}`}
            />
            <Show when={props.unit}>
              <span>{props.unit}</span>
            </Show>
          </div>
          <Show when={change()}>
            {(delta) => (
              <span data-sd-percentile-change="" data-tone={delta().tone}>
                <strong>{delta().text}</strong> vs {props.baseline!.label}
              </span>
            )}
          </Show>
        </div>
      </Show>
      <Histogram label={`${props.title} range`} samples={data()} marker={value()} unit={props.unit} bins={props.bins} />
    </section>
  )
}
