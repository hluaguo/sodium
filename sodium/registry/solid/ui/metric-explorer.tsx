import { createEffect, createMemo, createSignal, For, Show } from "solid-js"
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
  const [internalMetricId, setInternalMetricId] = createSignal<string | null>(null)
  const [internalPeriod, setInternalPeriod] = createSignal<string | null>(null)
  const [internalMode, setInternalMode] = createSignal<MetricChartMode | null>(null)
  const [internalPointKey, setInternalPointKey] = createSignal<string | null>(null)
  const [compareBaselineOverride, setCompareBaselineOverride] = createSignal<boolean | null>(null)

  const [plot, setPlot] = createSignal<HTMLElement>()
  const [plotWidth, setPlotWidth] = createSignal(640)
  createEffect(plot, (el) => (el ? observePlotWidth(el, setPlotWidth) : undefined))

  const title = createMemo(() => props.title ?? "Metrics")
  const periods = createMemo(() => (props.periods?.length ? props.periods : DEFAULT_METRIC_PERIODS))

  const activeMetricId = createMemo(() => {
    const list = props.metrics
    if (props.metricId !== undefined && list.some((m) => m.id === props.metricId)) return props.metricId
    const picked = internalMetricId()
    if (picked !== null && list.some((m) => m.id === picked)) return picked
    if (props.defaultMetricId !== undefined && list.some((m) => m.id === props.defaultMetricId))
      return props.defaultMetricId
    return list[0]?.id ?? ""
  })

  const activeMetric = createMemo(() => props.metrics.find((m) => m.id === activeMetricId()) ?? props.metrics[0])

  const activePeriodValue = createMemo(() => {
    const list = periods()
    if (props.period !== undefined && list.some((p) => p.value === props.period)) return props.period
    const picked = internalPeriod()
    if (picked !== null && list.some((p) => p.value === picked)) return picked
    if (props.defaultPeriod !== undefined && list.some((p) => p.value === props.defaultPeriod))
      return props.defaultPeriod
    return list[list.length - 1]?.value ?? ""
  })

  const activePeriod = createMemo(
    () => periods().find((p) => p.value === activePeriodValue()) ?? periods()[0] ?? DEFAULT_METRIC_PERIODS[0],
  )

  const chartMode = createMemo<MetricChartMode>(() => {
    if (props.chartMode !== undefined) return props.chartMode
    const picked = internalMode()
    if (picked !== null) return picked
    return props.defaultChartMode ?? "line"
  })

  const visiblePoints = createMemo(() => {
    const metric = activeMetric()
    if (!metric) return []
    return sliceMetricPoints(metric.points, activePeriod())
  })

  const summary = createMemo(() => {
    const metric = activeMetric()
    if (!metric) return computeMetricSummary([], { id: "", label: "", points: [] })
    return computeMetricSummary(visiblePoints(), metric)
  })

  const compareBaseline = createMemo(() => {
    if (!summary().hasBaseline) return false
    const override = compareBaselineOverride()
    if (override !== null) return override
    return props.defaultCompareBaseline ?? true
  })

  const geometry = createMemo(() => {
    const metric = activeMetric()
    if (!metric) return buildChartGeometry([], { id: "", label: "", points: [] }, false)
    return buildChartGeometry(visiblePoints(), metric, compareBaseline(), plotWidth(), undefined, chartMode())
  })

  const activePointIndex = createMemo(() => {
    const pts = visiblePoints()
    if (!pts.length) return -1
    const findKey = (key: string | null | undefined) => (key ? pts.findIndex((pt) => metricPointKey(pt) === key) : -1)

    const controlledIdx = findKey(props.selectedPointId)
    if (controlledIdx >= 0) return controlledIdx

    const pickedIdx = findKey(internalPointKey())
    if (pickedIdx >= 0) return pickedIdx

    const defaultIdx = findKey(props.defaultSelectedPointId)
    if (defaultIdx >= 0) return defaultIdx

    return pts.length - 1
  })

  const activePoint = createMemo(() => {
    const idx = activePointIndex()
    return idx >= 0 ? visiblePoints()[idx] : null
  })

  const activePlotted = createMemo(() => {
    const idx = activePointIndex()
    return idx >= 0 ? geometry().points[idx] : null
  })

  const pointSelectItems = createMemo(() => {
    const metric = activeMetric()
    if (!metric) return []
    return visiblePoints().map((pt) => ({
      value: metricPointKey(pt),
      label: `${pt.label} · ${formatMetricValue(pt.value, metric)}`,
    }))
  })

  const activeReadout = createMemo(() => {
    const pt = activePoint()
    const metric = activeMetric()
    if (!pt || !metric) return { value: 0, prefix: undefined, suffix: undefined, fractionDigits: 0 }
    return animatedReadoutProps(pt.value, metric)
  })

  const activeDelta = createMemo(() => {
    const pt = activePoint()
    const metric = activeMetric()
    if (!pt || !metric) return null
    const higherIsBetter = metric.higherIsBetter ?? true
    if (compareBaseline() && pt.baseline !== undefined) {
      return {
        delta: computeMetricDelta(pt.value, pt.baseline, higherIsBetter),
        context: "vs baseline",
      }
    }
    const idx = activePointIndex()
    const prev = idx > 0 ? visiblePoints()[idx - 1] : null
    if (prev) {
      return {
        delta: computeMetricDelta(pt.value, prev.value, higherIsBetter),
        context: `vs ${prev.label}`,
      }
    }
    return {
      delta: summary().delta,
      context: "period",
    }
  })

  const selectPointByIndex = (index: number) => {
    const pts = visiblePoints()
    const metric = activeMetric()
    if (!pts.length || !metric) return
    const clamped = Math.max(0, Math.min(pts.length - 1, index))
    const pt = pts[clamped]
    const key = metricPointKey(pt)
    if (props.selectedPointId === undefined) setInternalPointKey(key)
    props.onSelectedPointChange?.(pt, metric)
  }

  const selectPointByKey = (key: string) => {
    const idx = visiblePoints().findIndex((pt) => metricPointKey(pt) === key)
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

  const handlePlotPointer = (event: PointerEvent & { currentTarget: SVGSVGElement }) => {
    const rect = event.currentTarget.getBoundingClientRect()
    if (!rect.width) return
    const svgX = ((event.clientX - rect.left) / rect.width) * geometry().width
    const idx = findNearestPointIndex(geometry(), svgX, chartMode())
    if (idx >= 0 && idx !== activePointIndex()) selectPointByIndex(idx)
  }

  const handlePlotKeyDown = (event: KeyboardEvent) => {
    const pts = visiblePoints()
    if (!pts.length) return
    const idx = activePointIndex()
    if (event.key === "ArrowLeft") {
      event.preventDefault()
      selectPointByIndex(idx - 1)
    } else if (event.key === "ArrowRight") {
      event.preventDefault()
      selectPointByIndex(idx + 1)
    } else if (event.key === "Home") {
      event.preventDefault()
      selectPointByIndex(0)
    } else if (event.key === "End") {
      event.preventDefault()
      selectPointByIndex(pts.length - 1)
    } else if (event.key === "PageUp") {
      event.preventDefault()
      selectPointByIndex(idx - 5)
    } else if (event.key === "PageDown") {
      event.preventDefault()
      selectPointByIndex(idx + 5)
    }
  }

  return (
    <section data-slot="metric-explorer" data-sodium-block="metric-explorer" aria-label={title()}>
      <header data-me-header="">
        <h2>{title()}</h2>
        <div data-me-controls="">
          <Show when={summary().hasBaseline}>
            <label data-me-baseline-toggle="">
              <Switch
                size="sm"
                aria-label="Compare baseline"
                checked={compareBaseline()}
                onCheckedChange={(checked) => setCompareBaselineOverride(checked)}
              />
              <span>Baseline</span>
            </label>
          </Show>

          <ToggleGroup
            aria-label="Chart mode"
            size="sm"
            variant="outline"
            deselectable={false}
            value={[chartMode()]}
            onValueChange={handleModeChange}
          >
            <Toggle value="line" aria-label="Line chart">
              Line
            </Toggle>
            <Toggle value="bar" aria-label="Bar chart">
              Bars
            </Toggle>
          </ToggleGroup>

          <Show when={periods().length > 1}>
            <div data-me-period-select="">
              <Select
                items={periods()}
                value={activePeriodValue()}
                onValueChange={(value) => {
                  if (typeof value === "string") handlePeriodChange(value)
                }}
              >
                <SelectTrigger aria-label="Time period" />
                <SelectContent>
                  <For each={periods()}>{(item) => <SelectItem value={item.value}>{item.label}</SelectItem>}</For>
                </SelectContent>
              </Select>
            </div>
          </Show>
        </div>
      </header>

      <Show when={props.metrics.length > 1}>
        <div data-me-metric-bar="">
          <Tabs value={activeMetricId()} onValueChange={handleMetricChange}>
            <TabsList aria-label="Metric" variant="underline">
              <For each={props.metrics}>{(metric) => <TabsTab value={metric.id}>{metric.label}</TabsTab>}</For>
            </TabsList>
          </Tabs>
        </div>
      </Show>

      <Show when={activeMetric()}>
        {(metric) => (
          <>
            <div data-me-readout="">
              <div data-me-headline="">
                <span data-me-headline-label="">
                  {activePoint() ? `${metric().label} · ${activePoint()!.label}` : metric().label}
                </span>
                <div data-me-headline-row="">
                  <div data-me-value="">
                    <AnimatedNumber
                      label={metric().label}
                      value={activeReadout().value}
                      prefix={activeReadout().prefix}
                      suffix={activeReadout().suffix}
                      fractionDigits={activeReadout().fractionDigits}
                    />
                  </div>
                  <Show when={activeDelta()?.delta}>
                    {(d) => (
                      <span data-me-delta="" data-tone={d().tone}>
                        {`${d().text} ${activeDelta()?.context ?? ""}`}
                      </span>
                    )}
                  </Show>
                </div>
              </div>

              <div data-me-stats="">
                <div data-me-stat="">
                  <span data-me-stat-label="">Avg</span>
                  <span data-me-stat-value="">{formatMetricValue(summary().average, metric())}</span>
                </div>
                <Show when={summary().min}>
                  {(minPt) => (
                    <div data-me-stat="">
                      <span data-me-stat-label="">Min</span>
                      <span data-me-stat-value="">{formatMetricValue(minPt().value, metric())}</span>
                    </div>
                  )}
                </Show>
                <Show when={summary().max}>
                  {(maxPt) => (
                    <div data-me-stat="">
                      <span data-me-stat-label="">Max</span>
                      <span data-me-stat-value="">{formatMetricValue(maxPt().value, metric())}</span>
                    </div>
                  )}
                </Show>
                <Show when={metric().target !== undefined}>
                  <div data-me-stat="">
                    <span data-me-stat-label="">{metric().targetLabel ?? "Target"}</span>
                    <span data-me-stat-value="">
                      <span
                        data-me-status-dot=""
                        data-status={summary().targetMet ? "success" : "warning"}
                        aria-hidden="true"
                      />
                      {formatMetricValue(metric().target!, metric())}
                    </span>
                  </div>
                </Show>
              </div>
            </div>

            <div data-me-chart-wrap="">
              <div
                ref={(el) => setPlot(el)}
                data-me-plot=""
                tabindex={0}
                role="group"
                aria-roledescription="interactive time series chart"
                aria-label={`${metric().label} over ${activePeriod().label}. Use Left and Right arrow keys to inspect data points.`}
                onKeyDown={handlePlotKeyDown}
              >
                <svg
                  viewBox={`0 0 ${geometry().width} ${geometry().height}`}
                  role="img"
                  aria-label={`${metric().label} ${chartMode()} chart`}
                  onPointerMove={handlePlotPointer}
                  onPointerDown={handlePlotPointer}
                >
                  <For each={geometry().yTicks} keyed={false}>
                    {(tick) => (
                      <g>
                        <line
                          data-me-grid-line=""
                          x1={geometry().plotLeft}
                          y1={tick().y}
                          x2={geometry().plotRight}
                          y2={tick().y}
                        />
                        <text
                          data-me-axis-label=""
                          x={geometry().plotLeft - 8}
                          y={tick().y}
                          text-anchor="end"
                          dominant-baseline="middle"
                        >
                          {tick().label}
                        </text>
                      </g>
                    )}
                  </For>

                  <Show when={geometry().targetY !== null}>
                    <g>
                      <line
                        data-me-target-line=""
                        x1={geometry().plotLeft}
                        y1={geometry().targetY!}
                        x2={geometry().plotRight}
                        y2={geometry().targetY!}
                      />
                      <text
                        data-me-target-label=""
                        x={geometry().plotRight}
                        y={geometry().targetY! - 6}
                        text-anchor="end"
                      >
                        {metric().targetLabel ?? `Target ${formatMetricValue(metric().target!, metric())}`}
                      </text>
                    </g>
                  </Show>

                  <Show
                    when={chartMode() === "line"}
                    fallback={
                      <g>
                        <For each={geometry().points}>
                          {(pt) => (
                            <rect
                              data-me-bar=""
                              data-active={pt.index === activePointIndex() ? "" : undefined}
                              data-status={
                                pt.point.status && pt.point.status !== "normal" ? pt.point.status : undefined
                              }
                              x={pt.barX}
                              y={pt.barY}
                              width={pt.barWidth}
                              height={pt.barHeight}
                              rx={3}
                              onClick={() => selectPointByIndex(pt.index)}
                            />
                          )}
                        </For>
                        <Show when={compareBaseline() && geometry().baselinePath}>
                          <path data-me-baseline-line="" d={geometry().baselinePath} />
                        </Show>
                      </g>
                    }
                  >
                    <g>
                      <Show when={geometry().areaPath}>
                        <path data-me-area="" d={geometry().areaPath} />
                      </Show>
                      <Show when={compareBaseline() && geometry().baselinePath}>
                        <path data-me-baseline-line="" d={geometry().baselinePath} />
                      </Show>
                      <Show when={geometry().linePath}>
                        <path data-me-series-line="" d={geometry().linePath} />
                      </Show>
                      <Show when={activePlotted()}>
                        {(pt) => (
                          <line
                            data-me-cursor=""
                            x1={pt().x}
                            y1={geometry().plotTop}
                            x2={pt().x}
                            y2={geometry().plotBottom}
                          />
                        )}
                      </Show>
                      <For each={geometry().points}>
                        {(pt) => (
                          <Show
                            when={pt.point.status && pt.point.status !== "normal" && pt.index !== activePointIndex()}
                          >
                            <circle data-me-marker="" data-status={pt.point.status} cx={pt.x} cy={pt.y} r={3} />
                          </Show>
                        )}
                      </For>
                      <Show when={activePlotted()}>
                        {(pt) => (
                          <circle
                            data-me-active-dot=""
                            data-status={
                              pt().point.status && pt().point.status !== "normal" ? pt().point.status : undefined
                            }
                            cx={pt().x}
                            cy={pt().y}
                            r={4.5}
                          />
                        )}
                      </Show>
                    </g>
                  </Show>

                  <For each={geometry().xTicks}>
                    {(tick) => (
                      <text
                        data-me-axis-label=""
                        x={tick.x}
                        y={geometry().height - 6}
                        text-anchor={
                          tick.index === 0 ? "start" : tick.index === geometry().points.length - 1 ? "end" : "middle"
                        }
                      >
                        {tick.label}
                      </text>
                    )}
                  </For>
                </svg>
              </div>

              <Show when={compareBaseline() || metric().target !== undefined}>
                <div data-me-legend="">
                  <span data-me-legend-item="">
                    <span data-me-legend-line="" aria-hidden="true" />
                    <span>{metric().label}</span>
                  </span>
                  <Show when={compareBaseline()}>
                    <span data-me-legend-item="">
                      <span data-me-legend-line="" data-kind="baseline" aria-hidden="true" />
                      <span>Baseline</span>
                    </span>
                  </Show>
                  <Show when={metric().target !== undefined}>
                    <span data-me-legend-item="">
                      <span data-me-legend-line="" data-kind="target" aria-hidden="true" />
                      <span>{metric().targetLabel ?? "Target"}</span>
                    </span>
                  </Show>
                </div>
              </Show>
            </div>

            <Show when={activePoint()}>
              {(point) => (
                <div data-me-point-bar="">
                  <div data-me-point-info="" aria-live="polite">
                    <div data-me-point-primary="">
                      <strong>{point().label}</strong>
                      <span data-me-point-val="">{formatMetricValue(point().value, metric())}</span>
                      <Show when={compareBaseline() && point().baseline !== undefined}>
                        <span data-me-point-sub="">{`baseline ${formatMetricValue(point().baseline!, metric())}`}</span>
                      </Show>
                    </div>
                    <Show when={point().note}>
                      {(note) => (
                        <p data-me-point-note="">
                          <Show when={point().status && point().status !== "normal"}>
                            <span data-me-status-dot="" data-status={point().status} aria-hidden="true" />
                          </Show>
                          <span>{note()}</span>
                        </p>
                      )}
                    </Show>
                  </div>

                  <div data-me-point-nav="">
                    <div data-me-point-select="">
                      <Select
                        items={pointSelectItems()}
                        value={metricPointKey(point())}
                        onValueChange={(value) => {
                          if (typeof value === "string") selectPointByKey(value)
                        }}
                      >
                        <SelectTrigger aria-label="Inspect data point" />
                        <SelectContent>
                          <For each={pointSelectItems()}>
                            {(item) => <SelectItem value={item.value}>{item.label}</SelectItem>}
                          </For>
                        </SelectContent>
                      </Select>
                    </div>

                    <div data-me-step-buttons="">
                      <Button
                        variant="outline"
                        size="icon"
                        aria-label="Previous point"
                        disabled={activePointIndex() <= 0}
                        onClick={() => selectPointByIndex(activePointIndex() - 1)}
                      >
                        <svg
                          viewBox="0 0 16 16"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="1.5"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          aria-hidden="true"
                        >
                          <path d="m10 4-4 4 4 4" />
                        </svg>
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        aria-label="Next point"
                        disabled={activePointIndex() < 0 || activePointIndex() >= visiblePoints().length - 1}
                        onClick={() => selectPointByIndex(activePointIndex() + 1)}
                      >
                        <svg
                          viewBox="0 0 16 16"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="1.5"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          aria-hidden="true"
                        >
                          <path d="m6 4 4 4-4 4" />
                        </svg>
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </Show>

            <Collapsible>
              <CollapsibleTrigger aria-label="Data table">Data table</CollapsibleTrigger>
              <CollapsiblePanel>
                <div data-me-table-scroll="">
                  <table data-me-table="">
                    <thead>
                      <tr>
                        <th>Period</th>
                        <th>{metric().label}</th>
                        <Show when={summary().hasBaseline}>
                          <th>Baseline</th>
                          <th>Delta</th>
                        </Show>
                        <th>Note</th>
                      </tr>
                    </thead>
                    <tbody>
                      <For each={visiblePoints()}>
                        {(pt, idx) => {
                          const rowDelta = () =>
                            computeMetricDelta(pt.value, pt.baseline, metric().higherIsBetter ?? true)
                          return (
                            <tr data-selected={idx() === activePointIndex() ? "" : undefined}>
                              <td>
                                <button
                                  type="button"
                                  data-me-row-btn=""
                                  aria-current={idx() === activePointIndex() ? "true" : undefined}
                                  onClick={() => selectPointByIndex(idx())}
                                >
                                  {pt.label}
                                </button>
                              </td>
                              <td data-me-table-mono="">{formatMetricValue(pt.value, metric())}</td>
                              <Show when={summary().hasBaseline}>
                                <td data-me-table-mono="">
                                  {pt.baseline !== undefined ? formatMetricValue(pt.baseline, metric()) : "—"}
                                </td>
                                <td>
                                  <Show when={rowDelta()} fallback={<span data-me-table-mono="">—</span>}>
                                    {(d) => (
                                      <span data-me-delta="" data-tone={d().tone}>
                                        {d().text}
                                      </span>
                                    )}
                                  </Show>
                                </td>
                              </Show>
                              <td data-me-table-note="">{pt.note ?? "—"}</td>
                            </tr>
                          )
                        }}
                      </For>
                    </tbody>
                  </table>
                </div>
              </CollapsiblePanel>
            </Collapsible>
          </>
        )}
      </Show>
    </section>
  )
}
