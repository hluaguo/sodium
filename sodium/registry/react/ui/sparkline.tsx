"use client"
import { useMemo } from "react"
import { plotSeries, type SeriesDomain, type SeriesValue } from "@/lib/sodium-plot-series"
import "./sparkline.css"

export type SparklineProps = {
  values: readonly SeriesValue[]
  label?: string
  domain?: SeriesDomain
  area?: boolean
  showEnd?: boolean
}

export function Sparkline(props: SparklineProps) {
  const plot = useMemo(
    () => plotSeries(props.values, { domain: props.domain, resolution: 256 }),
    [props.values, props.domain],
  )
  const last = plot.last
  return (
    <span
      data-slot="sparkline"
      role={props.label ? "img" : undefined}
      aria-label={props.label}
      aria-hidden={props.label ? undefined : "true"}
      data-empty={plot.extent ? undefined : ""}
    >
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {props.area && <path data-slot="sparkline-area" d={plot.area} />}
        <path data-slot="sparkline-line" d={plot.line} />
        <path data-slot="sparkline-dots" d={plot.dots} />
        {props.showEnd && last && <path data-slot="sparkline-end" d={"M" + last.x + " " + last.y + "h0"} />}
      </svg>
    </span>
  )
}
