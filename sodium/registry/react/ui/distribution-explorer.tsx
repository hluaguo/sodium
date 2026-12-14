"use client"
import { useMemo, useState } from "react"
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
  const [local, setLocal] = useState<Percentile>(props.defaultPercentile ?? 50)
  const percentile = props.percentile ?? local
  const data = useMemo(() => asDistribution(props.samples), [props.samples])
  const reference = props.baseline?.samples
  const baseline = useMemo(() => reference && asDistribution(reference), [reference])
  const value = data.percentile(percentile)
  const delta = distributionChange(value, baseline?.percentile(percentile), props.better)
  const choose = (next: string | null) => {
    const p = percentiles.find((item) => String(item) === next)
    if (!p || p === percentile) return
    if (props.percentile === undefined) setLocal(p)
    props.onPercentileChange?.(p)
  }
  return (
    <section data-slot="distribution-explorer" data-sodium-block="" aria-label={props.title}>
      <header data-slot="distribution-explorer-header">
        <h2 data-slot="distribution-explorer-title">{props.title}</h2>
        {props.onPercentileChange || (data.count > 0 && props.percentile === undefined) ? (
          <SegmentedControl size="sm" aria-label="Percentile" value={String(percentile)} onValueChange={choose}>
            {percentiles.map((p) => (
              <SegmentedControlItem key={p} value={String(p)}>
                P{p}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        ) : (
          <span>P{percentile}</span>
        )}
      </header>
      {value !== undefined && (
        <div data-slot="distribution-explorer-summary" aria-live="polite" aria-atomic="true">
          <div data-sd-percentile-value="">
            <AnimatedNumber
              value={value}
              fractionDigits={props.fractionDigits}
              label={`P${percentile} ${props.title}`}
            />
            {props.unit && <span>{props.unit}</span>}
          </div>
          {delta && (
            <span data-sd-percentile-change="" data-tone={delta.tone}>
              <strong>{delta.text}</strong> vs {props.baseline!.label}
            </span>
          )}
        </div>
      )}
      <Histogram label={`${props.title} range`} samples={data} marker={value} unit={props.unit} bins={props.bins} />
    </section>
  )
}
