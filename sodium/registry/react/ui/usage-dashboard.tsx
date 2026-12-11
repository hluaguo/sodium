"use client"
import { useRef, useState } from "react"
import type { CSSProperties } from "react"
import { Button } from "@/components/ui/button"
import { Select, SelectTrigger, SelectContent, SelectItem } from "@/components/ui/select"
import { AnimatedNumber } from "@/components/ui/animated-number"
import { ContextUsageMeter } from "@/components/ui/context-usage-meter"
import { type UsageData, usageDate, usageHistory, compact, money } from "@/lib/sodium-usage-dashboard"
import { downloadText } from "@/lib/sodium-download-text"
import { toCsv } from "@/lib/sodium-csv"
import { flipKeyed } from "@/lib/sodium-flip"
import { hoverCollection } from "@/lib/sodium-hover-collection"
import "./block-layout.css"
import "./usage-dashboard.css"

export type { UsageData, UsageDay, UsagePeriod } from "@/lib/sodium-usage-dashboard"

function useBlockState<T>(initial: () => T) {
  const [value, set] = useState(initial)
  return [() => value, set] as const
}

const periods = [
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
]

export type UsageDashboardProps = { data?: UsageData; onExport?: (csv: string) => void }

export function UsageDashboard(props: UsageDashboardProps = {}) {
  return (
    <section data-sodium-block="usage-dashboard" data-block-shell="" aria-label="Usage dashboard">
      {props.data ? (
        <UsageReport data={props.data} onExport={props.onExport} />
      ) : (
        <p data-block-muted="">No usage data.</p>
      )}
    </section>
  )
}

function UsageReport(props: UsageDashboardProps & { data: UsageData }) {
  const [period, setPeriod] = useBlockState<"7" | "30">(() => "7")
  const [hovered, setHovered] = useState<string>()
  const plot = useRef<HTMLDivElement>(null)
  function changePeriod(value: "7" | "30") {
    if (period() === value) return
    flipKeyed(
      plot.current,
      "[data-block-chart-col]",
      "data-sd-hover-item",
      () => {
        setHovered(undefined)
        setPeriod(value)
        return true
      },
      { scale: true },
    )
  }
  const current = () => props.data[period()]
  const history = () => usageHistory(current().series)
  const quotaPct = () => (current().quota ? Math.round((current().tokens / current().quota) * 100) : 0)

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
        <h2>Usage overview</h2>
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
                {periods.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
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
          <span data-block-xs="">{`${quotaPct()}% of ${compact(current().quota)} cap`}</span>
        </div>
        <div data-block-kpi="">
          <span data-block-xs="">Cost</span>
          <strong>
            <AnimatedNumber value={current().cost} prefix="$" fractionDigits={2} label="Total cost" />
          </strong>
          <span data-block-xs="">{`${current().runs ? money(current().cost / current().runs) : "—"} / run`}</span>
        </div>
        <div data-block-kpi="">
          <span data-block-xs="">Runs</span>
          <strong>
            <AnimatedNumber value={current().runs} label="Total runs" />
          </strong>
          <span data-block-xs="">{`${period()} days`}</span>
        </div>
      </div>

      <div data-block-main-side="">
        <div data-block-pane="">
          <div data-block-row="">
            <h3>Daily token history</h3>
            <span data-block-mono="" data-block-xs="">{`Peak · ${history().peakLabel} · ${period()} days`}</span>
          </div>
          <div data-block-chart-frame="">
            <div
              ref={plot}
              data-block-chart-plot=""
              role="img"
              aria-label={"Daily token usage over " + period() + " days"}
              {...hoverCollection((item) => setHovered(item?.dataset.sdHoverItem))}
            >
              {current().series.map((point) => (
                <div
                  key={point.date}
                  data-block-chart-col=""
                  data-sd-hover-item={point.date}
                  data-hovered={hovered === point.date ? "" : undefined}
                  title={usageDate(point.date) + " · " + compact(point.tokens)}
                  data-peak={point.date === history().peak?.date ? "" : undefined}
                >
                  <span
                    data-block-chart-bar=""
                    style={{ "--block-bar": history().percent(point.tokens) / 100 } as CSSProperties}
                    aria-hidden="true"
                  />
                </div>
              ))}
            </div>
            <div data-block-chart-ticks="" aria-hidden="true">
              {history().ticks.map((tick) => (
                <span key={tick}>{tick}</span>
              ))}
            </div>
          </div>
        </div>

        <aside data-block-pane="rail">
          {current().quota > 0 ? (
            <ContextUsageMeter
              label="Token quota"
              capacity={current().quota}
              segments={current().breakdown.map((row) => ({ label: row.label, tokens: row.tokens }))}
            />
          ) : (
            <p data-block-muted="">No token quota set.</p>
          )}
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
            {current().breakdown.map((row, index) => {
              const share = current().tokens ? row.tokens / current().tokens : 0
              return (
                <tr key={row.label}>
                  <td>
                    <span data-block-inline="">
                      <i data-sd-context-segment="" data-sd-context-tone={index % 5} aria-hidden="true" />
                      {row.label}
                    </span>
                  </td>
                  <td data-block-mono="" data-block-muted="">{`${Math.round(share * 100)}%`}</td>
                  <td data-block-mono="">{compact(row.tokens)}</td>
                  <td data-block-mono="">{money(row.cost)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </>
  )
}
