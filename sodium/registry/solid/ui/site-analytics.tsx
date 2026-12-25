import { Dynamic } from "@solidjs/web"
import { createMemo, createSignal, For, Show } from "solid-js"
import { downloadText } from "@/lib/sodium-download-text"
import {
  csvHeader,
  importTraffic,
  metrics,
  trackMetric,
  trafficCalendar,
  trafficReport,
  trafficSeries,
  type SiteAnalyticsProps,
  type TrafficRow,
  type TrafficView,
} from "@/lib/sodium-site-analytics"
import { AnimatedNumber } from "./animated-number"
import { Button } from "./button"
import { ChartBrush } from "./chart-brush"
import { CopyButton } from "./copy-button"
import { CsvImport, type CsvDataset } from "./csv-import"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "./dialog"
import { LineChart } from "./line-chart"
import { RankedBreakdown } from "./ranked-breakdown"
import { SegmentedControl, SegmentedControlItem } from "./segmented-control"
import { Sparkline } from "./sparkline"
import { StatusIndicator } from "./status-indicator"
import { Toggle, ToggleGroup } from "./toggle"
import "./site-analytics.css"

export type {
  SiteAnalyticsProps,
  TrafficExport,
  TrafficMetric,
  TrafficRow,
  TrafficView,
} from "@/lib/sodium-site-analytics"

type Opened = { name: string; rows: TrafficRow[] }

export function SiteAnalytics(props: SiteAnalyticsProps = {}) {
  const [opened, setOpened] = createSignal<Opened>()
  const [error, setError] = createSignal("")
  const [dialog, setDialog] = createSignal(false)
  const [view, setView] = createSignal<TrafficView>(() => ({ metric: props.defaultMetric ?? "visits" }))
  const calendar = createMemo(() => trafficCalendar(opened()?.rows ?? props.rows ?? []))
  const page = createMemo(() => view().page)
  const source = createMemo(() => view().source)
  const series = createMemo(() => trafficSeries(calendar(), page(), source()))
  const active = createMemo(() => trafficReport(calendar(), series(), view()))
  function update(patch: Partial<TrafficView>) {
    const next = { ...view(), ...patch }
    setView(next)
    setError("")
    props.onViewChange?.(next)
  }
  function chooseMetric(ids: string[]) {
    const metric = metrics.find(({ id }) => id === ids[0])
    if (metric) update({ metric: metric.id })
  }
  function choosePeriod(id: string | null) {
    const option = calendar().presets.find((entry) => entry.value === id)
    if (option) update({ range: [option.start, calendar().buckets.length - 1] })
  }
  async function replace(data?: CsvDataset) {
    const next = data ? { name: data.name, rows: importTraffic(data) } : undefined
    if (next) await props.onImport?.(next.rows, next.name)
    setOpened(next)
    setView({ metric: props.defaultMetric ?? "visits" })
    setError("")
    setDialog(false)
  }
  async function save() {
    const file = active()?.exportFile()
    if (!file?.count) return
    setError("")
    try {
      if (props.onExport) await props.onExport(file)
      else downloadText(file.name, file.csv, "text/csv;charset=utf-8")
    } catch (error) {
      setError(error instanceof Error && error.message ? error.message : "Could not export traffic. Try again.")
    }
  }
  return (
    <div data-slot="site-analytics">
      <div data-sd-analytics-page="">
        <header data-slot="site-analytics-header">
          <div data-sd-analytics-heading="">
            <Dynamic component={`h${props.headingLevel ?? 1}` as const} data-slot="site-analytics-title">
              {opened()?.name ?? props.title ?? "Site analytics"}
            </Dynamic>
            <Show when={active()}>
              <StatusIndicator
                status={opened() ? "idle" : "running"}
                label={(opened() ? "File" : "Live window") + " · " + calendar().window}
              />
            </Show>
          </div>
          <Show when={active()}>
            {(report) => (
              <div data-sd-analytics-toolbar="">
                <span data-sd-analytics-dates="">{report().span}</span>
                <Show when={view().page}>
                  <Button
                    variant="secondary"
                    size="sm"
                    aria-label={"Clear page " + view().page}
                    onClick={() => update({ page: undefined })}
                  >
                    <span>{view().page}</span> <span aria-hidden="true">×</span>
                  </Button>
                </Show>
                <Show when={view().source}>
                  <Button
                    variant="secondary"
                    size="sm"
                    aria-label={"Clear source " + view().source}
                    onClick={() => update({ source: undefined })}
                  >
                    <span>{view().source}</span> <span aria-hidden="true">×</span>
                  </Button>
                </Show>
                <Show when={calendar().presets.length > 1}>
                  <SegmentedControl
                    size="sm"
                    aria-label="Time range"
                    value={report().preset}
                    onValueChange={choosePeriod}
                  >
                    <For each={calendar().presets} keyed={(option) => option.value}>
                      {(option) => <SegmentedControlItem value={option().value}>{option().label}</SegmentedControlItem>}
                    </For>
                  </SegmentedControl>
                </Show>
              </div>
            )}
          </Show>
          <div data-sd-analytics-actions="">
            <Show when={opened()}>
              <Button variant="ghost" onClick={() => replace()}>
                Close file
              </Button>
            </Show>
            <Dialog open={dialog()} onOpenChange={setDialog}>
              <DialogTrigger>Open CSV</DialogTrigger>
              <DialogContent data-sd-analytics-dialog="">
                <DialogTitle>Import traffic</DialogTitle>
                <div data-sd-analytics-columns="">
                  <code>{csvHeader}</code>
                  <CopyButton size="sm" label="Copy CSV header" text={csvHeader} />
                </div>
                <CsvImport onImport={replace} />
              </DialogContent>
            </Dialog>
            <Button onClick={save} disabled={!active()?.count}>
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M8 2v8m-3-3 3 3 3-3M2 10v3a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-3" />
              </svg>
              Export CSV
            </Button>
          </div>
        </header>
        <Show when={error()}>
          <p data-sd-analytics-error="" role="alert">
            {error()}
          </p>
        </Show>
        <Show
          when={active()}
          fallback={<p data-sd-analytics-empty="">Open a CSV to explore visits, page views and conversions.</p>}
        >
          {(report) => (
            <>
              <div data-sd-analytics-deck="">
                <ToggleGroup
                  data-sd-analytics-metrics=""
                  variant="ghost"
                  aria-label="Chart metric"
                  value={[view().metric]}
                  deselectable={false}
                  onValueChange={chooseMetric}
                >
                  <For each={report().summary} keyed={(metric) => metric.id}>
                    {(metric) => (
                      <Toggle
                        value={metric().id}
                        aria-label={metric().label}
                        title={metric().delta ? "Compared with " + report().previousSpan : undefined}
                        onPointerMove={trackMetric}
                        aria-description={
                          metric().amount +
                          (metric().delta ? ", " + metric().delta + " compared with " + report().previousSpan : "")
                        }
                      >
                        <span data-sd-analytics-plane="">
                          <span data-sd-analytics-caption="">
                            <span data-sd-analytics-name="">{metric().label}</span>
                            <Show when={metric().delta}>
                              <span data-sd-analytics-delta={metric().direction}>{metric().delta}</span>
                            </Show>
                          </span>
                          <span data-sd-analytics-stat="">
                            <strong>
                              <AnimatedNumber label={metric().label + " total"} value={metric().value} />
                            </strong>
                            <Sparkline values={metric().history} area showEnd />
                          </span>
                        </span>
                      </Toggle>
                    )}
                  </For>
                </ToggleGroup>
                <div data-sd-analytics-plane="" data-sd-analytics-rate="">
                  <span data-sd-analytics-caption="">
                    <span data-sd-analytics-name="">Conversion rate</span>
                    <span data-sd-analytics-depth="">{report().depth} pages/visit</span>
                  </span>
                  <span data-sd-analytics-stat="">
                    <strong>
                      <Show when={report().conversionRate !== undefined} fallback="—">
                        <AnimatedNumber
                          label="Conversion rate"
                          value={report().conversionRate!}
                          fractionDigits={2}
                          suffix="%"
                        />
                      </Show>
                    </strong>
                    <span data-sd-analytics-meter="">
                      <span data-sd-analytics-track="" aria-hidden="true">
                        <span style={{ transform: "scaleX(" + report().rateWeight + ")" }} />
                      </span>
                      <span>Peak {report().peakRate}</span>
                    </span>
                  </span>
                </div>
              </div>
              <div data-sd-analytics-stage="">
                <div data-slot="site-analytics-trend">
                  <LineChart
                    label={report().title + " by " + calendar().interval}
                    points={report().chart}
                    area
                    zeroBased
                  />
                  <Show when={calendar().buckets.length > 2}>
                    <ChartBrush
                      label="Visible period"
                      points={report().timeline}
                      value={[report().start, report().end]}
                      onValueChange={(range) => update({ range })}
                      showLabels={false}
                    />
                  </Show>
                  <dl data-sd-analytics-facts="" aria-label={report().title + " statistics"}>
                    <div>
                      <dt>Peak day</dt>
                      <dd>{report().peak}</dd>
                    </div>
                    <div>
                      <dt>Daily average</dt>
                      <dd>{report().average}</dd>
                    </div>
                    <div title={report().previousSpan}>
                      <dt>Previous period</dt>
                      <dd>{report().previous}</dd>
                    </div>
                  </dl>
                </div>
                <div data-sd-analytics-insights="">
                  <section data-slot="site-analytics-conversion">
                    <header>
                      <h2 data-slot="site-analytics-subtitle">Conversion by source</h2>
                      <Show when={report().conversion.average}>
                        <span>Average {report().conversion.average}</span>
                      </Show>
                    </header>
                    <Show
                      when={report().conversion.rows.length}
                      fallback={<p data-sd-analytics-empty="">No visits in this period.</p>}
                    >
                      <ol
                        data-filtered={view().source ? "" : undefined}
                        style={{ "--_average": report().conversion.averageWeight }}
                      >
                        <For each={report().conversion.rows} keyed={(row) => row.id}>
                          {(row) => (
                            <li
                              data-above={row().above ? "" : undefined}
                              data-current={row().id === view().source ? "" : undefined}
                              title={row().detail}
                            >
                              <span>{row().id}</span>
                              <span data-sd-analytics-track="" aria-hidden="true">
                                <span style={{ transform: "scaleX(" + row().weight + ")" }} />
                              </span>
                              <span>{row().rate}</span>
                            </li>
                          )}
                        </For>
                      </ol>
                    </Show>
                  </section>
                  <section data-slot="site-analytics-rhythm">
                    <header>
                      <h2 data-slot="site-analytics-subtitle">Weekly rhythm</h2>
                      <span>Average {report().title.toLowerCase()} by weekday</span>
                    </header>
                    <ul>
                      <For each={report().cadence} keyed={(day) => day.label}>
                        {(day) => (
                          <li data-peak={day().weight === 1 ? "" : undefined}>
                            <span data-sd-analytics-column="" aria-hidden="true">
                              <span style={{ transform: "scaleY(" + day().weight + ")" }} />
                            </span>
                            <span>{day().label}</span>
                            <span data-sd-analytics-reading="" title={day().amount}>
                              {day().reading}
                            </span>
                          </li>
                        )}
                      </For>
                    </ul>
                  </section>
                </div>
              </div>
              <div data-slot="site-analytics-breakdowns">
                <RankedBreakdown
                  title="Landing pages"
                  items={report().pages}
                  value={view().page ?? null}
                  onValueChange={(id) => update({ page: id ?? undefined })}
                  pageSize={8}
                />
                <RankedBreakdown
                  title="Sources"
                  items={report().sources}
                  value={view().source ?? null}
                  onValueChange={(id) => update({ source: id ?? undefined })}
                  pageSize={8}
                />
              </div>
            </>
          )}
        </Show>
      </div>
    </div>
  )
}
