"use client"
import { useMemo, useState } from "react"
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
  const Heading = `h${props.headingLevel ?? 1}` as const
  const [opened, setOpened] = useState<Opened>()
  const [error, setError] = useState("")
  const [dialog, setDialog] = useState(false)
  const [view, setView] = useState<TrafficView>(() => ({ metric: props.defaultMetric ?? "visits" }))
  const rows = opened?.rows ?? props.rows
  const calendar = useMemo(() => trafficCalendar(rows ?? []), [rows])
  const series = useMemo(() => trafficSeries(calendar, view.page, view.source), [calendar, view.page, view.source])
  const report = useMemo(() => trafficReport(calendar, series, view), [calendar, series, view])
  function update(patch: Partial<TrafficView>) {
    const next = { ...view, ...patch }
    setView(next)
    setError("")
    props.onViewChange?.(next)
  }
  function chooseMetric(ids: string[]) {
    const metric = metrics.find(({ id }) => id === ids[0])
    if (metric) update({ metric: metric.id })
  }
  function choosePeriod(id: string | null) {
    const option = calendar.presets.find((entry) => entry.value === id)
    if (option) update({ range: [option.start, calendar.buckets.length - 1] })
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
    const file = report?.exportFile()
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
          <Heading data-slot="site-analytics-title">{opened?.name ?? props.title ?? "Site analytics"}</Heading>
          <div data-sd-analytics-actions="">
            {opened && (
              <Button variant="ghost" size="sm" onClick={() => replace()}>
                Close file
              </Button>
            )}
            <Dialog open={dialog} onOpenChange={setDialog}>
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
            <Button size="sm" onClick={save} disabled={!report?.count}>
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M8 2v8m-3-3 3 3 3-3M2 10v3a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-3" />
              </svg>
              Export CSV
            </Button>
          </div>
        </header>
        {error && (
          <p data-sd-analytics-error="" role="alert">
            {error}
          </p>
        )}
        {report ? (
          <>
            <div data-sd-analytics-toolbar="">
              <span data-sd-analytics-dates="">{report.span}</span>
              {view.page && (
                <Button
                  variant="secondary"
                  size="sm"
                  aria-label={"Clear page " + view.page}
                  onClick={() => update({ page: undefined })}
                >
                  <span>{view.page}</span> <span aria-hidden="true">×</span>
                </Button>
              )}
              {view.source && (
                <Button
                  variant="secondary"
                  size="sm"
                  aria-label={"Clear source " + view.source}
                  onClick={() => update({ source: undefined })}
                >
                  <span>{view.source}</span> <span aria-hidden="true">×</span>
                </Button>
              )}
              {calendar.presets.length > 1 && (
                <SegmentedControl size="sm" aria-label="Time range" value={report.preset} onValueChange={choosePeriod}>
                  {calendar.presets.map((option) => (
                    <SegmentedControlItem key={option.value} value={option.value}>
                      {option.label}
                    </SegmentedControlItem>
                  ))}
                </SegmentedControl>
              )}
            </div>
            <ToggleGroup
              data-sd-analytics-metrics=""
              variant="ghost"
              aria-label="Chart metric"
              value={[view.metric]}
              deselectable={false}
              onValueChange={chooseMetric}
            >
              {report.summary.map((metric) => (
                <Toggle
                  key={metric.id}
                  value={metric.id}
                  aria-label={metric.label}
                  aria-description={
                    metric.amount + (metric.delta ? ", " + metric.delta + " compared with " + report.previousSpan : "")
                  }
                >
                  <span data-sd-analytics-name="">{metric.label}</span>
                  <span data-sd-analytics-stat="">
                    <strong>{metric.amount}</strong>
                    {metric.delta && <span title={"Compared with " + report.previousSpan}>{metric.delta}</span>}
                  </span>
                </Toggle>
              ))}
            </ToggleGroup>
            <div data-slot="site-analytics-trend">
              <LineChart label={report.title + " by " + calendar.interval} points={report.chart} area zeroBased />
              {calendar.buckets.length > 2 && (
                <ChartBrush
                  label="Visible period"
                  points={report.timeline}
                  value={[report.start, report.end]}
                  onValueChange={(range) => update({ range })}
                  showLabels={false}
                />
              )}
            </div>
            <div data-slot="site-analytics-breakdowns">
              <RankedBreakdown
                title="Landing pages"
                items={report.pages}
                value={view.page ?? null}
                onValueChange={(id) => update({ page: id ?? undefined })}
                pageSize={6}
              />
              <RankedBreakdown
                title="Sources"
                items={report.sources}
                value={view.source ?? null}
                onValueChange={(id) => update({ source: id ?? undefined })}
                pageSize={6}
              />
            </div>
          </>
        ) : (
          <p data-sd-analytics-empty="">Open a CSV to explore visits, page views and conversions.</p>
        )}
      </div>
    </div>
  )
}
