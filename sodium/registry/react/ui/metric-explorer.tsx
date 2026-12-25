"use client"
import { useCallback, useMemo, useState, type KeyboardEvent, type PointerEvent } from "react"
import { AnimatedNumber } from "./animated-number"
import { Button } from "./button"
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "./collapsible"
import { Select, SelectContent, SelectItem, SelectTrigger } from "./select"
import { Switch } from "./switch"
import { Tabs, TabsList, TabsTab } from "./tabs"
import { Toggle, ToggleGroup } from "./toggle"
import {
  animatedReadoutProps,
  buildChartGeometry,
  computeMetricDelta,
  computeMetricSummary,
  DEFAULT_METRIC_PERIODS,
  findNearestPointIndex,
  formatMetricValue,
  metricPointKey,
  observePlotWidth,
  sliceMetricPoints,
  type MetricChartMode,
  type MetricDataPoint,
  type MetricDelta,
  type MetricDeltaTone,
  type MetricExplorerProps,
  type MetricFormat,
  type MetricPeriod,
  type MetricPointStatus,
  type MetricSeries,
} from "@/lib/sodium-metric-explorer"
import "./metric-explorer.css"

export type {
  MetricChartMode,
  MetricDataPoint,
  MetricDelta,
  MetricDeltaTone,
  MetricExplorerProps,
  MetricFormat,
  MetricPeriod,
  MetricPointStatus,
  MetricSeries,
}

export function MetricExplorer(props: MetricExplorerProps) {
  const [internalMetricId, setInternalMetricId] = useState<string | null>(null)
  const [internalPeriod, setInternalPeriod] = useState<string | null>(null)
  const [internalMode, setInternalMode] = useState<MetricChartMode | null>(null)
  const [internalPointKey, setInternalPointKey] = useState<string | null>(null)
  const [compareBaselineOverride, setCompareBaselineOverride] = useState<boolean | null>(null)

  const [plotWidth, setPlotWidth] = useState(640)
  const plot = useCallback((el: HTMLDivElement) => observePlotWidth(el, setPlotWidth), [])

  const title = props.title ?? "Metrics"
  const periods = props.periods?.length ? props.periods : DEFAULT_METRIC_PERIODS

  const activeMetricId = useMemo(() => {
    const list = props.metrics
    if (props.metricId !== undefined && list.some((m) => m.id === props.metricId)) return props.metricId
    if (internalMetricId !== null && list.some((m) => m.id === internalMetricId)) return internalMetricId
    if (props.defaultMetricId !== undefined && list.some((m) => m.id === props.defaultMetricId))
      return props.defaultMetricId
    return list[0]?.id ?? ""
  }, [props.metrics, props.metricId, internalMetricId, props.defaultMetricId])

  const activeMetric = useMemo(
    () => props.metrics.find((m) => m.id === activeMetricId) ?? props.metrics[0],
    [props.metrics, activeMetricId],
  )

  const activePeriodValue = useMemo(() => {
    if (props.period !== undefined && periods.some((p) => p.value === props.period)) return props.period
    if (internalPeriod !== null && periods.some((p) => p.value === internalPeriod)) return internalPeriod
    if (props.defaultPeriod !== undefined && periods.some((p) => p.value === props.defaultPeriod))
      return props.defaultPeriod
    return periods[periods.length - 1]?.value ?? ""
  }, [periods, props.period, internalPeriod, props.defaultPeriod])

  const activePeriod = useMemo(
    () => periods.find((p) => p.value === activePeriodValue) ?? periods[0] ?? DEFAULT_METRIC_PERIODS[0],
    [periods, activePeriodValue],
  )

  const chartMode: MetricChartMode = props.chartMode ?? internalMode ?? props.defaultChartMode ?? "line"

  const visiblePoints = useMemo(() => {
    if (!activeMetric) return []
    return sliceMetricPoints(activeMetric.points, activePeriod)
  }, [activeMetric, activePeriod])

  const summary = useMemo(() => {
    if (!activeMetric) return computeMetricSummary([], { id: "", label: "", points: [] })
    return computeMetricSummary(visiblePoints, activeMetric)
  }, [visiblePoints, activeMetric])

  const compareBaseline = summary.hasBaseline
    ? (compareBaselineOverride ?? props.defaultCompareBaseline ?? true)
    : false

  const geometry = useMemo(() => {
    if (!activeMetric) return buildChartGeometry([], { id: "", label: "", points: [] }, false)
    return buildChartGeometry(visiblePoints, activeMetric, compareBaseline, plotWidth, undefined, chartMode)
  }, [visiblePoints, activeMetric, compareBaseline, plotWidth, chartMode])

  const activePointIndex = useMemo(() => {
    if (!visiblePoints.length) return -1
    const findKey = (key: string | null | undefined) =>
      key ? visiblePoints.findIndex((pt) => metricPointKey(pt) === key) : -1

    const controlledIdx = findKey(props.selectedPointId)
    if (controlledIdx >= 0) return controlledIdx

    const pickedIdx = findKey(internalPointKey)
    if (pickedIdx >= 0) return pickedIdx

    const defaultIdx = findKey(props.defaultSelectedPointId)
    if (defaultIdx >= 0) return defaultIdx

    return visiblePoints.length - 1
  }, [visiblePoints, props.selectedPointId, internalPointKey, props.defaultSelectedPointId])

  const activePoint = activePointIndex >= 0 ? visiblePoints[activePointIndex] : null
  const activePlotted = activePointIndex >= 0 ? geometry.points[activePointIndex] : null

  const pointSelectItems = useMemo(() => {
    if (!activeMetric) return []
    return visiblePoints.map((pt) => ({
      value: metricPointKey(pt),
      label: `${pt.label} · ${formatMetricValue(pt.value, activeMetric)}`,
    }))
  }, [visiblePoints, activeMetric])

  const activeReadout = useMemo(() => {
    if (!activePoint || !activeMetric) return { value: 0, prefix: undefined, suffix: undefined, fractionDigits: 0 }
    return animatedReadoutProps(activePoint.value, activeMetric)
  }, [activePoint, activeMetric])

  const activeDelta = useMemo(() => {
    if (!activePoint || !activeMetric) return null
    const higherIsBetter = activeMetric.higherIsBetter ?? true
    if (compareBaseline && activePoint.baseline !== undefined) {
      return {
        delta: computeMetricDelta(activePoint.value, activePoint.baseline, higherIsBetter),
        context: "vs baseline",
      }
    }
    const prev = activePointIndex > 0 ? visiblePoints[activePointIndex - 1] : null
    if (prev) {
      return {
        delta: computeMetricDelta(activePoint.value, prev.value, higherIsBetter),
        context: `vs ${prev.label}`,
      }
    }
    return {
      delta: summary.delta,
      context: "period",
    }
  }, [activePoint, activeMetric, compareBaseline, activePointIndex, visiblePoints, summary.delta])

  const selectPointByIndex = (index: number) => {
    if (!visiblePoints.length || !activeMetric) return
    const clamped = Math.max(0, Math.min(visiblePoints.length - 1, index))
    const pt = visiblePoints[clamped]
    const key = metricPointKey(pt)
    if (props.selectedPointId === undefined) setInternalPointKey(key)
    props.onSelectedPointChange?.(pt, activeMetric)
  }

  const selectPointByKey = (key: string) => {
    const idx = visiblePoints.findIndex((pt) => metricPointKey(pt) === key)
    if (idx >= 0) selectPointByIndex(idx)
  }

  const handleMetricChange = (value: string | null) => {
    if (!value) return
    if (props.metricId === undefined) setInternalMetricId(value)
    if (props.selectedPointId === undefined) setInternalPointKey(null)
    props.onMetricChange?.(value)
  }

  const handlePeriodChange = (value: string | null) => {
    if (!value) return
    if (props.period === undefined) setInternalPeriod(value)
    props.onPeriodChange?.(value)
  }

  const handleModeChange = (values: string[]) => {
    const next = values[0]
    if (next !== "line" && next !== "bar") return
    if (props.chartMode === undefined) setInternalMode(next)
    props.onChartModeChange?.(next)
  }

  const handlePlotPointer = (event: PointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    if (!rect.width) return
    const svgX = ((event.clientX - rect.left) / rect.width) * geometry.width
    const idx = findNearestPointIndex(geometry, svgX, chartMode)
    if (idx >= 0 && idx !== activePointIndex) selectPointByIndex(idx)
  }

  const handlePlotKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!visiblePoints.length) return
    if (event.key === "ArrowLeft") {
      event.preventDefault()
      selectPointByIndex(activePointIndex - 1)
    } else if (event.key === "ArrowRight") {
      event.preventDefault()
      selectPointByIndex(activePointIndex + 1)
    } else if (event.key === "Home") {
      event.preventDefault()
      selectPointByIndex(0)
    } else if (event.key === "End") {
      event.preventDefault()
      selectPointByIndex(visiblePoints.length - 1)
    } else if (event.key === "PageUp") {
      event.preventDefault()
      selectPointByIndex(activePointIndex - 5)
    } else if (event.key === "PageDown") {
      event.preventDefault()
      selectPointByIndex(activePointIndex + 5)
    }
  }

  return (
    <section data-slot="metric-explorer" data-sodium-block="metric-explorer" aria-label={title}>
      <header data-me-header="">
        <h2>{title}</h2>
        <div data-me-controls="">
          {summary.hasBaseline ? (
            <label data-me-baseline-toggle="">
              <Switch
                size="sm"
                aria-label="Compare baseline"
                checked={compareBaseline}
                onCheckedChange={(checked) => setCompareBaselineOverride(checked)}
              />
              <span>Baseline</span>
            </label>
          ) : null}

          <ToggleGroup
            aria-label="Chart mode"
            size="sm"
            variant="outline"
            deselectable={false}
            value={[chartMode]}
            onValueChange={handleModeChange}
          >
            <Toggle value="line" aria-label="Line chart">
              Line
            </Toggle>
            <Toggle value="bar" aria-label="Bar chart">
              Bars
            </Toggle>
          </ToggleGroup>

          {periods.length > 1 ? (
            <div data-me-period-select="">
              <Select
                items={periods}
                value={activePeriodValue}
                onValueChange={(value) => {
                  if (typeof value === "string") handlePeriodChange(value)
                }}
              >
                <SelectTrigger aria-label="Time period" />
                <SelectContent>
                  {periods.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}
        </div>
      </header>

      {props.metrics.length > 1 ? (
        <div data-me-metric-bar="">
          <Tabs value={activeMetricId} onValueChange={handleMetricChange}>
            <TabsList aria-label="Metric" variant="underline">
              {props.metrics.map((metric) => (
                <TabsTab key={metric.id} value={metric.id}>
                  {metric.label}
                </TabsTab>
              ))}
            </TabsList>
          </Tabs>
        </div>
      ) : null}

      {activeMetric ? (
        <>
          <div data-me-readout="">
            <div data-me-headline="">
              <span data-me-headline-label="">
                {activePoint ? `${activeMetric.label} · ${activePoint.label}` : activeMetric.label}
              </span>
              <div data-me-headline-row="">
                <div data-me-value="">
                  <AnimatedNumber
                    label={activeMetric.label}
                    value={activeReadout.value}
                    prefix={activeReadout.prefix}
                    suffix={activeReadout.suffix}
                    fractionDigits={activeReadout.fractionDigits}
                  />
                </div>
                {activeDelta?.delta ? (
                  <span data-me-delta="" data-tone={activeDelta.delta.tone}>
                    {`${activeDelta.delta.text} ${activeDelta.context}`}
                  </span>
                ) : null}
              </div>
            </div>

            <div data-me-stats="">
              <div data-me-stat="">
                <span data-me-stat-label="">Avg</span>
                <span data-me-stat-value="">{formatMetricValue(summary.average, activeMetric)}</span>
              </div>
              {summary.min ? (
                <div data-me-stat="">
                  <span data-me-stat-label="">Min</span>
                  <span data-me-stat-value="">{formatMetricValue(summary.min.value, activeMetric)}</span>
                </div>
              ) : null}
              {summary.max ? (
                <div data-me-stat="">
                  <span data-me-stat-label="">Max</span>
                  <span data-me-stat-value="">{formatMetricValue(summary.max.value, activeMetric)}</span>
                </div>
              ) : null}
              {activeMetric.target !== undefined ? (
                <div data-me-stat="">
                  <span data-me-stat-label="">{activeMetric.targetLabel ?? "Target"}</span>
                  <span data-me-stat-value="">
                    <span
                      data-me-status-dot=""
                      data-status={summary.targetMet ? "success" : "warning"}
                      aria-hidden="true"
                    />
                    {formatMetricValue(activeMetric.target, activeMetric)}
                  </span>
                </div>
              ) : null}
            </div>
          </div>

          <div data-me-chart-wrap="">
            <div
              ref={plot}
              data-me-plot=""
              tabIndex={0}
              role="group"
              aria-roledescription="interactive time series chart"
              aria-label={`${activeMetric.label} over ${activePeriod.label}. Use Left and Right arrow keys to inspect data points.`}
              onKeyDown={handlePlotKeyDown}
            >
              <svg
                viewBox={`0 0 ${geometry.width} ${geometry.height}`}
                role="img"
                aria-label={`${activeMetric.label} ${chartMode} chart`}
                onPointerMove={handlePlotPointer}
                onPointerDown={handlePlotPointer}
              >
                {geometry.yTicks.map((tick) => (
                  <g key={tick.y}>
                    <line data-me-grid-line="" x1={geometry.plotLeft} y1={tick.y} x2={geometry.plotRight} y2={tick.y} />
                    <text
                      data-me-axis-label=""
                      x={geometry.plotLeft - 8}
                      y={tick.y}
                      textAnchor="end"
                      dominantBaseline="middle"
                    >
                      {tick.label}
                    </text>
                  </g>
                ))}

                {geometry.targetY !== null ? (
                  <g>
                    <line
                      data-me-target-line=""
                      x1={geometry.plotLeft}
                      y1={geometry.targetY}
                      x2={geometry.plotRight}
                      y2={geometry.targetY}
                    />
                    <text data-me-target-label="" x={geometry.plotRight} y={geometry.targetY - 6} textAnchor="end">
                      {activeMetric.targetLabel ?? `Target ${formatMetricValue(activeMetric.target!, activeMetric)}`}
                    </text>
                  </g>
                ) : null}

                {chartMode === "line" ? (
                  <g>
                    {geometry.areaPath ? <path data-me-area="" d={geometry.areaPath} /> : null}
                    {compareBaseline && geometry.baselinePath ? (
                      <path data-me-baseline-line="" d={geometry.baselinePath} />
                    ) : null}
                    {geometry.linePath ? <path data-me-series-line="" d={geometry.linePath} /> : null}
                    {activePlotted ? (
                      <line
                        data-me-cursor=""
                        x1={activePlotted.x}
                        y1={geometry.plotTop}
                        x2={activePlotted.x}
                        y2={geometry.plotBottom}
                      />
                    ) : null}
                    {geometry.points.map((pt) =>
                      pt.point.status && pt.point.status !== "normal" && pt.index !== activePointIndex ? (
                        <circle
                          key={pt.key}
                          data-me-marker=""
                          data-status={pt.point.status}
                          cx={pt.x}
                          cy={pt.y}
                          r={3}
                        />
                      ) : null,
                    )}
                    {activePlotted ? (
                      <circle
                        data-me-active-dot=""
                        data-status={
                          activePlotted.point.status && activePlotted.point.status !== "normal"
                            ? activePlotted.point.status
                            : undefined
                        }
                        cx={activePlotted.x}
                        cy={activePlotted.y}
                        r={4.5}
                      />
                    ) : null}
                  </g>
                ) : (
                  <g>
                    {geometry.points.map((pt) => (
                      <rect
                        key={pt.key}
                        data-me-bar=""
                        data-active={pt.index === activePointIndex ? "" : undefined}
                        data-status={pt.point.status && pt.point.status !== "normal" ? pt.point.status : undefined}
                        x={pt.barX}
                        y={pt.barY}
                        width={pt.barWidth}
                        height={pt.barHeight}
                        rx={3}
                        onClick={() => selectPointByIndex(pt.index)}
                      />
                    ))}
                    {compareBaseline && geometry.baselinePath ? (
                      <path data-me-baseline-line="" d={geometry.baselinePath} />
                    ) : null}
                  </g>
                )}

                {geometry.xTicks.map((tick) => (
                  <text
                    key={tick.index}
                    data-me-axis-label=""
                    x={tick.x}
                    y={geometry.height - 6}
                    textAnchor={
                      tick.index === 0 ? "start" : tick.index === geometry.points.length - 1 ? "end" : "middle"
                    }
                  >
                    {tick.label}
                  </text>
                ))}
              </svg>
            </div>

            {compareBaseline || activeMetric.target !== undefined ? (
              <div data-me-legend="">
                <span data-me-legend-item="">
                  <span data-me-legend-line="" aria-hidden="true" />
                  <span>{activeMetric.label}</span>
                </span>
                {compareBaseline ? (
                  <span data-me-legend-item="">
                    <span data-me-legend-line="" data-kind="baseline" aria-hidden="true" />
                    <span>Baseline</span>
                  </span>
                ) : null}
                {activeMetric.target !== undefined ? (
                  <span data-me-legend-item="">
                    <span data-me-legend-line="" data-kind="target" aria-hidden="true" />
                    <span>{activeMetric.targetLabel ?? "Target"}</span>
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>

          {activePoint ? (
            <div data-me-point-bar="">
              <div data-me-point-info="" aria-live="polite">
                <div data-me-point-primary="">
                  <strong>{activePoint.label}</strong>
                  <span data-me-point-val="">{formatMetricValue(activePoint.value, activeMetric)}</span>
                  {compareBaseline && activePoint.baseline !== undefined ? (
                    <span data-me-point-sub="">
                      {`baseline ${formatMetricValue(activePoint.baseline, activeMetric)}`}
                    </span>
                  ) : null}
                </div>
                {activePoint.note ? (
                  <p data-me-point-note="">
                    {activePoint.status && activePoint.status !== "normal" ? (
                      <span data-me-status-dot="" data-status={activePoint.status} aria-hidden="true" />
                    ) : null}
                    <span>{activePoint.note}</span>
                  </p>
                ) : null}
              </div>

              <div data-me-point-nav="">
                <div data-me-point-select="">
                  <Select
                    items={pointSelectItems}
                    value={metricPointKey(activePoint)}
                    onValueChange={(value) => {
                      if (typeof value === "string") selectPointByKey(value)
                    }}
                  >
                    <SelectTrigger aria-label="Inspect data point" />
                    <SelectContent>
                      {pointSelectItems.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div data-me-step-buttons="">
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="Previous point"
                    disabled={activePointIndex <= 0}
                    onClick={() => selectPointByIndex(activePointIndex - 1)}
                  >
                    <svg
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="m10 4-4 4 4 4" />
                    </svg>
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="Next point"
                    disabled={activePointIndex < 0 || activePointIndex >= visiblePoints.length - 1}
                    onClick={() => selectPointByIndex(activePointIndex + 1)}
                  >
                    <svg
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="m6 4 4 4-4 4" />
                    </svg>
                  </Button>
                </div>
              </div>
            </div>
          ) : null}

          <Collapsible>
            <CollapsibleTrigger aria-label="Data table">Data table</CollapsibleTrigger>
            <CollapsiblePanel>
              <div data-me-table-scroll="">
                <table data-me-table="">
                  <thead>
                    <tr>
                      <th>Period</th>
                      <th>{activeMetric.label}</th>
                      {summary.hasBaseline ? (
                        <>
                          <th>Baseline</th>
                          <th>Delta</th>
                        </>
                      ) : null}
                      <th>Note</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visiblePoints.map((pt, idx) => {
                      const rowDelta = computeMetricDelta(pt.value, pt.baseline, activeMetric.higherIsBetter ?? true)
                      return (
                        <tr key={metricPointKey(pt)} data-selected={idx === activePointIndex ? "" : undefined}>
                          <td>
                            <button
                              type="button"
                              data-me-row-btn=""
                              aria-current={idx === activePointIndex ? "true" : undefined}
                              onClick={() => selectPointByIndex(idx)}
                            >
                              {pt.label}
                            </button>
                          </td>
                          <td data-me-table-mono="">{formatMetricValue(pt.value, activeMetric)}</td>
                          {summary.hasBaseline ? (
                            <>
                              <td data-me-table-mono="">
                                {pt.baseline !== undefined ? formatMetricValue(pt.baseline, activeMetric) : "—"}
                              </td>
                              <td>
                                {rowDelta ? (
                                  <span data-me-delta="" data-tone={rowDelta.tone}>
                                    {rowDelta.text}
                                  </span>
                                ) : (
                                  <span data-me-table-mono="">—</span>
                                )}
                              </td>
                            </>
                          ) : null}
                          <td data-me-table-note="">{pt.note ?? "—"}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </CollapsiblePanel>
          </Collapsible>
        </>
      ) : null}
    </section>
  )
}
