"use client"
import type { CSSProperties } from "react"
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "./collapsible"
import { AnimatedNumber } from "./animated-number"
import "./interactive-metric-card.css"

export type InteractiveMetricCardProps = {
  label: string
  value: number
  change?: string
  trend?: "up" | "down" | "neutral"
  series: number[]
  detail?: string
  prefix?: string
  suffix?: string
  fractionDigits?: number
  defaultOpen?: boolean
}
export function InteractiveMetricCard(props: InteractiveMetricCardProps) {
  const scale = () => Math.max(1, ...props.series)
  return (
    <div data-slot="interactive-metric-card">
      <div data-sd-metric-top="">
        <span>{props.label}</span>
        <span data-sd-metric-change="" data-trend={props.trend ?? "neutral"}>
          {props.change}
        </span>
      </div>
      <div data-sd-metric-value="">
        <AnimatedNumber
          label={props.label}
          value={props.value}
          prefix={props.prefix}
          suffix={props.suffix}
          fractionDigits={props.fractionDigits}
        />
      </div>
      <div data-sd-metric-chart="" aria-label="Recent measurements" role="img">
        {props.series.map((point, i) => (
          <span
            key={i}
            style={{ "--sd-metric-scale": Math.max(0.06, Math.max(0, point) / scale()) } as CSSProperties}
            aria-hidden="true"
          />
        ))}
      </div>
      <Collapsible defaultOpen={props.defaultOpen}>
        <CollapsibleTrigger aria-label={props.label + " details"}>Details</CollapsibleTrigger>
        <CollapsiblePanel>
          <span>{props.detail ?? "No additional details."}</span>
        </CollapsiblePanel>
      </Collapsible>
    </div>
  )
}
