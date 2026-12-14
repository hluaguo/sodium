import { Dynamic } from "@solidjs/web"
import { createMemo, createSignal, For, Show } from "solid-js"
import { downloadText } from "@/lib/sodium-download-text"
import {
  csvHeader,
  importTraffic,
  metrics,
  trafficCalendar,
  trafficReport,
  trafficSeries,
  type SiteAnalyticsProps,
  type TrafficRow,
  type TrafficView,
} from "@/lib/sodium-site-analytics"
import { Button } from "./button"
import { ChartBrush } from "./chart-brush"
import { CopyButton } from "./copy-button"
import { CsvImport, type CsvDataset } from "./csv-import"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "./dialog"
import { LineChart } from "./line-chart"
import { RankedBreakdown } from "./ranked-breakdown"
import { SegmentedControl, SegmentedControlItem } from "./segmented-control"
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
          <Dynamic component={`h${props.headingLevel ?? 1}` as const} data-slot="site-analytics-title">
            {opened()?.name ?? props.title ?? "Site analytics"}
          </Dynamic>
          <div data-sd-analytics-actions="">
            <Show when={opened()}>
              <Button variant="ghost" size="sm" onClick={() => replace()}>
                Close file
              </Button>
            </Show>
            <Dialog open={dialog()} onOpenChange={setDialog}>
              <DialogTrigger size="sm">Open CSV</DialogTrigger>
              <DialogContent data-sd-analytics-dialog="">
                <DialogTitle>Import traffic</DialogTitle>
                <div data-sd-analytics-columns="">
                  <code>{csvHeader}</code>
                  <CopyButton size="sm" label="Copy CSV header" text={csvHeader} />
                </div>
                <CsvImport onImport={replace} />
              </DialogContent>
            </Dialog>
            <Button size="sm" onClick={save} disabled={!active()?.count}>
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
                      aria-description={
                        metric().amount +
                        (metric().delta ? ", " + metric().delta + " compared with " + report().previousSpan : "")
                      }
                    >
                      <span data-sd-analytics-name="">{metric().label}</span>
                      <span data-sd-analytics-stat="">
                        <strong>{metric().amount}</strong>
                        <Show when={metric().delta}>
                          <span title={"Compared with " + report().previousSpan}>{metric().delta}</span>
                        </Show>
                      </span>
                    </Toggle>
                  )}
                </For>
              </ToggleGroup>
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
              </div>
              <div data-slot="site-analytics-breakdowns">
                <RankedBreakdown
                  title="Landing pages"
                  items={report().pages}
                  value={view().page ?? null}
                  onValueChange={(id) => update({ page: id ?? undefined })}
                  pageSize={6}
                />
                <RankedBreakdown
                  title="Sources"
                  items={report().sources}
                  value={view().source ?? null}
                  onValueChange={(id) => update({ source: id ?? undefined })}
                  pageSize={6}
                />
              </div>
            </>
          )}
        </Show>
      </div>
    </div>
  )
}
