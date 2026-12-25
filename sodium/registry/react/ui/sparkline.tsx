"use client"
import { useMemo } from "react"
import { plotBars, plotSeries, type SeriesDomain, type SeriesValue } from "@/lib/sodium-plot-series"
import "./sparkline.css"

export type SparklineProps = {
  values: readonly SeriesValue[]
  variant?: "line" | "bar"
  label?: string
  domain?: SeriesDomain
  area?: boolean
  showEnd?: boolean
  active?: number
}

function Bars(props: SparklineProps) {
  const plot = useMemo(
    () => plotBars(props.values, { domain: props.domain, resolution: 128 }),
    [props.values, props.domain],
  )
  return (
    <span
      data-slot="sparkline-bars"
      aria-hidden="true"
      style={{ gap: `min(0.25rem, ${22 / Math.max(1, plot.bars.length)}%)` }}
    >
      {plot.bars.map((bar, i) => (
        <span
          key={i}
          data-slot="sparkline-bar"
          data-end={props.showEnd && i === plot.last ? "" : undefined}
          data-active={i === props.active ? "" : undefined}
          style={{ top: bar.top + "%", height: bar.height + "%" }}
        />
      ))}
    </span>
  )
}

function Line(props: SparklineProps) {
  const plot = useMemo(
    () => plotSeries(props.values, { domain: props.domain, resolution: 256 }),
    [props.values, props.domain],
  )
  const last = plot.last
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {props.area && <path data-slot="sparkline-area" d={plot.area} />}
      <path data-slot="sparkline-line" d={plot.line} />
      <path data-slot="sparkline-dots" d={plot.dots} />
      {props.showEnd && last && <path data-slot="sparkline-end" d={"M" + last.x + " " + last.y + "h0"} />}
    </svg>
  )
}

export function Sparkline(props: SparklineProps) {
  return (
    <span
      data-slot="sparkline"
      role={props.label ? "img" : undefined}
      aria-label={props.label}
      aria-hidden={props.label ? undefined : "true"}
      data-variant={props.variant ?? "line"}
      data-empty={props.values.some((v) => v != null && Number.isFinite(v)) ? undefined : ""}
    >
      {props.variant === "bar" ? <Bars {...props} /> : <Line {...props} />}
    </span>
  )
}
