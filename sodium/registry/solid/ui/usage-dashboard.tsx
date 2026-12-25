import { createMemo, createSignal, For, Show } from "solid-js"
import { Button } from "@/components/ui/button"
import { Select, SelectTrigger, SelectContent, SelectItem } from "@/components/ui/select"
import { AnimatedNumber } from "@/components/ui/animated-number"
import { Meter, MeterLabel, MeterTrack, MeterIndicator } from "@/components/ui/meter"
import {
  compact,
  daySegments,
  dayStep,
  largestJobs,
  money,
  usageDate,
  usageHistory,
  usageLimit,
  type UsageData,
} from "@/lib/sodium-usage-dashboard"
import { downloadText } from "@/lib/sodium-download-text"
import { toCsv } from "@/lib/sodium-csv"
import { flipKeyed } from "@/lib/sodium-flip"
import { hoverCollection } from "@/lib/sodium-hover-collection"
import "./block-layout.css"
import "./usage-dashboard.css"

export type { UsageBudget, UsageData, UsageDay, UsageJob, UsagePeriod } from "@/lib/sodium-usage-dashboard"

const periods = [
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
]

export type UsageDashboardProps = {
  data?: UsageData
  defaultPeriod?: "7" | "30"
  onExport?: (csv: string) => void
}

export function UsageDashboard(props: UsageDashboardProps = {}) {
  return (
    <section data-sodium-block="usage-dashboard" data-block-shell="" aria-label="Usage dashboard">
      <Show when={props.data} fallback={<p data-block-usage-empty="">Usage appears here after the first run.</p>}>
        {(data) => <UsageReport data={data()} defaultPeriod={props.defaultPeriod} onExport={props.onExport} />}
      </Show>
    </section>
  )
}

function UsageReport(props: UsageDashboardProps & { data: UsageData }) {
  const [period, setPeriod] = createSignal<"7" | "30">(() => props.defaultPeriod ?? "7")
  const [hovered, setHovered] = createSignal<string>()
  const [day, setDay] = createSignal<string>()
  let plot: HTMLDivElement | undefined
  function changePeriod(value: "7" | "30") {
    if (period() === value) return
    flipKeyed(
      plot,
      "[data-block-chart-col]",
      "data-sd-hover-item",
      () => {
        setHovered(undefined)
        setDay(undefined)
        setPeriod(value)
        return true
      },
      { scale: true },
    )
  }
  const current = () => props.data[period()]
  const history = createMemo(() => usageHistory(current().series))
  const shown = () => {
    const date = hovered() ?? day()
    return current().series.find((point) => point.date === date) ?? history().peak
  }
  const jobs = createMemo(() => largestJobs(props.data.jobs ?? [], current().series, day()))
  const limit = createMemo(() => usageLimit(props.data, period()))

  function moveDay(event: KeyboardEvent, date: string) {
    const next = dayStep(current().series, date, event.key)
    if (!next) return
    event.preventDefault()
    setDay(next)
    plot?.querySelector<HTMLElement>(`[data-sd-hover-item="${next}"]`)?.focus()
  }

  function exportUsage() {
    const csv = toCsv([
      ["model", "tokens", "cost"],
      ...current().breakdown.map((row) => [row.label, row.tokens, row.cost.toFixed(2)]),
    ])
    if (props.onExport) props.onExport(csv)
    else downloadText("usage-" + period() + "-days.csv", csv, "text/csv")
  }

  return (
    <>
      <header data-block-topbar="">
        <h2>Usage</h2>
        <div data-block-actions="">
          <div data-block-select="">
            <Select
              items={periods}
              value={period()}
              onValueChange={(value) => {
                if (value === "7" || value === "30") changePeriod(value)
              }}
            >
              <SelectTrigger aria-label="Usage period" />
              <SelectContent>
                <For each={periods}>{(item) => <SelectItem value={item.value}>{item.label}</SelectItem>}</For>
              </SelectContent>
            </Select>
          </div>
          <Button variant="outline" size="sm" onClick={exportUsage}>
            Export CSV
          </Button>
        </div>
      </header>

      <div data-block-kpi-band="">
        <div data-block-kpi="">
          <span data-block-xs="">Tokens</span>
          <strong>
            <AnimatedNumber value={current().tokens} label="Total tokens" />
          </strong>
          <span data-block-xs="">{`${compact(current().tokens / Math.max(1, current().series.length))} a day`}</span>
        </div>
        <div data-block-kpi="">
          <span data-block-xs="">Cost</span>
          <strong>
            <AnimatedNumber value={current().cost} prefix="$" fractionDigits={2} label="Total cost" />
          </strong>
          <span data-block-xs="">
            {`${current().runs ? money(current().cost / current().runs) : "Nothing"} for each run`}
          </span>
        </div>
        <div data-block-kpi="">
          <span data-block-xs="">Runs</span>
          <strong>
            <AnimatedNumber value={current().runs} label="Total runs" />
          </strong>
          <span data-block-xs="">
            {`${compact(Math.round(current().runs / Math.max(1, current().series.length)))} a day`}
          </span>
        </div>
      </div>

      <div data-block-main-side="">
        <div data-block-pane="">
          <div data-block-row="">
            <h3>Tokens each day</h3>
            <span data-block-usage-readout="">
              {shown() ? `${usageDate(shown()!.date)}, ${compact(shown()!.tokens)}` : ""}
            </span>
          </div>
          <div data-block-chart-frame="">
            <div data-block-chart-lines="" aria-hidden="true">
              <For each={history().lines} keyed={false}>
                {(line) => (
                  <span style={{ "--_position": line().position }}>
                    <span>{line().label}</span>
                  </span>
                )}
              </For>
            </div>
            <div
              ref={plot}
              data-block-chart-plot=""
              data-selecting={day() ? "" : undefined}
              role="group"
              aria-label={"Tokens each day over " + period() + " days"}
              {...hoverCollection((item) => setHovered(item?.dataset.sdHoverItem))}
            >
              <For each={current().series} keyed={(point) => point.date}>
                {(point) => (
                  <button
                    type="button"
                    data-block-chart-col=""
                    data-sd-hover-item={point().date}
                    data-hovered={hovered() === point().date ? "" : undefined}
                    aria-label={`${usageDate(point().date)}, ${compact(point().tokens)} tokens`}
                    aria-pressed={day() === point().date ? "true" : "false"}
                    tabindex={(day() ?? current().series.at(-1)?.date) === point().date ? 0 : -1}
                    onClick={() => setDay(day() === point().date ? undefined : point().date)}
                    onKeyDown={(event) => moveDay(event, point().date)}
                  >
                    <span
                      data-block-chart-bar=""
                      style={{ "--block-bar": history().percent(point().tokens) / 100 }}
                      aria-hidden="true"
                    >
                      <For each={daySegments(point(), current().breakdown)} keyed={false}>
                        {(segment) => <i data-tone={segment().tone % 5} style={{ "flex-grow": segment().share }} />}
                      </For>
                    </span>
                  </button>
                )}
              </For>
            </div>
            <div data-block-chart-ticks="" aria-hidden="true">
              <For each={history().ticks}>{(tick) => <span>{tick}</span>}</For>
            </div>
          </div>
        </div>

        <aside data-block-pane="rail" data-block-usage-side="">
          <Show when={props.data.jobs?.length}>
            <div data-block-usage-jobs="">
              <div data-block-row="">
                <h3 aria-live="polite">{day() ? `What ran on ${usageDate(day()!)}` : "What used the most"}</h3>
                <Show when={day()}>
                  <Button variant="ghost" size="sm" onClick={() => setDay(undefined)}>
                    Show all days
                  </Button>
                </Show>
              </div>
              <ol>
                <For each={jobs()} keyed={(job) => job.name}>
                  {(job) => (
                    <li>
                      <strong>{job().name}</strong>
                      <span data-block-mono="">{compact(job().tokens)}</span>
                      <span data-block-usage-job="" aria-hidden="true">
                        <i style={{ "--_share": job().tokens / jobs()[0].tokens }} />
                      </span>
                    </li>
                  )}
                </For>
              </ol>
            </div>
          </Show>
          <Show when={limit()} fallback={<p data-block-muted="">No limit set.</p>}>
            {(cap) => (
              <div data-block-usage-limit="">
                <Meter
                  value={Math.min(cap().used, cap().limit)}
                  max={cap().limit}
                  aria-valuetext={`${compact(cap().used)} of ${compact(cap().limit)} tokens`}
                >
                  <MeterLabel>{cap().label}</MeterLabel>
                  <span data-block-mono="">{`${compact(cap().used)} of ${compact(cap().limit)}`}</span>
                  <MeterTrack>
                    <MeterIndicator />
                  </MeterTrack>
                </Meter>
                <p data-block-xs="">
                  <Show when={cap().late}>
                    <span data-block-dot="warning" aria-hidden="true" />
                  </Show>
                  {cap().note}
                </p>
              </div>
            )}
          </Show>
        </aside>
      </div>

      <div data-block-table-wrap="" data-block-table-band="">
        <table data-block-table="">
          <thead>
            <tr>
              <th>Model</th>
              <th>Share</th>
              <th>Tokens</th>
              <th>Cost</th>
            </tr>
          </thead>
          <tbody>
            <For each={current().breakdown} keyed={(row) => row.label}>
              {(row, index) => (
                <tr>
                  <td>
                    <span data-block-inline="">
                      <i data-block-usage-key="" data-tone={index() % 5} aria-hidden="true" />
                      {row().label}
                    </span>
                  </td>
                  <td data-block-mono="" data-block-muted="">
                    {`${current().tokens ? Math.round((row().tokens / current().tokens) * 100) : 0}%`}
                  </td>
                  <td data-block-mono="">{compact(row().tokens)}</td>
                  <td data-block-mono="">{money(row().cost)}</td>
                </tr>
              )}
            </For>
          </tbody>
        </table>
      </div>
    </>
  )
}
