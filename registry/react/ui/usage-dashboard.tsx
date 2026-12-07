"use client"
import { useState } from "react"
import type { CSSProperties } from "react"
import { Button } from "@/components/ui/button"
import { Select, SelectTrigger, SelectContent, SelectItem } from "@/components/ui/select"
import { AnimatedNumber } from "@/components/ui/animated-number"
import { ContextUsageMeter } from "@/components/ui/context-usage-meter"
import { usage, compact, money, downloadFile } from "@/lib/sodium-blocks-data"
import "./block-shell.css"

function useBlockState<T>(initial: () => T) {
  const [value, set] = useState(initial)
  return [() => value, set] as const
}

const periods = [
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
]

export type UsageDashboardProps = { data?: typeof usage; onExport?: (csv: string) => void }

export function UsageDashboard(props: UsageDashboardProps = {}) {
  const [period, setPeriod] = useBlockState<"7" | "30">(() => "7")
  const current = () => (props.data ?? usage)[period()]
  const quotaPct = () => Math.round((current().tokens / current().quota) * 100)
  const topModel = () => [...current().breakdown].sort((a, b) => b.tokens - a.tokens)[0]
  const topShare = () => Math.round((topModel().tokens / current().tokens) * 100)

  function exportUsage() {
    const csv = ["model,tokens,cost", ...current().breakdown.map((row) => [row.label, row.tokens, row.cost.toFixed(2)].join(","))].join("\n")
    if (props.onExport) props.onExport(csv)
    else downloadFile("usage-" + period() + "-days.csv", csv, "text/csv")
  }

  return (
    <section data-sodium-block="usage-dashboard" aria-label="Usage dashboard">
      <header data-block-topbar="">
        <h2>Usage overview</h2>
        <div data-block-actions="">
          <div data-block-select="">
            <Select items={periods} value={period()} onValueChange={(value) => { if (value === "7" || value === "30") setPeriod(value) }}>
              <SelectTrigger aria-label="Usage period" />
              <SelectContent>
                {periods.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <Button variant="outline" size="sm" onClick={exportUsage}>Export CSV</Button>
        </div>
      </header>

      <p data-block-lead="">
        <strong>{`${compact(current().tokens)} tokens`}</strong>
        {" across "}
        <strong>{`${current().runs.toLocaleString("en-US")} runs`}</strong>
        {". "}
        <strong>{topModel().label}</strong>
        {` accounts for ${topShare()}% — ${compact(current().quota - current().tokens)} remaining.`}
      </p>

      <div data-block-kpi-band="">
        <div data-block-kpi="">
          <span data-block-xs="">Tokens</span>
          <strong><AnimatedNumber value={current().tokens} label="Total tokens" /></strong>
          <span data-block-xs="">{`${quotaPct()}% of ${compact(current().quota)} cap`}</span>
        </div>
        <div data-block-kpi="">
          <span data-block-xs="">Cost</span>
          <strong><AnimatedNumber value={current().cost} prefix="$" fractionDigits={2} label="Total cost" /></strong>
          <span data-block-xs="">{`${money(current().cost / current().runs)} / run`}</span>
        </div>
        <div data-block-kpi="">
          <span data-block-xs="">Runs</span>
          <strong><AnimatedNumber value={current().runs} label="Total runs" /></strong>
          <span data-block-xs="">{`${period()} days`}</span>
        </div>
      </div>

      <div data-block-main-side="">
        <div data-block-pane="">
          <div data-block-row="">
            <h3>Token history</h3>
            <span data-block-mono="" data-block-xs="">{`${period()} days`}</span>
          </div>
          <div data-block-chart-frame="">
            <div data-block-chart-plot="" role="img" aria-label={"Relative token usage over " + period() + " days"}>
              <span data-block-chart-callout="">{`Peak · ${current().peakLabel}`}</span>
              {current().series.map((point, idx) => (
                <div key={idx} data-block-chart-col="" data-peak={idx === current().peakIndex ? "" : undefined}>
                  <span data-block-chart-bar="" style={{ "--block-bar": point + "%" } as CSSProperties} aria-hidden="true" />
                </div>
              ))}
            </div>
            <div data-block-chart-ticks="" aria-hidden="true">
              {current().ticks.map((tick) => <span key={tick}>{tick}</span>)}
            </div>
          </div>
        </div>

        <aside data-block-pane="rail">
          <ContextUsageMeter
            label="Token quota"
            capacity={current().quota}
            segments={current().breakdown.map((row) => ({ label: row.label, tokens: row.tokens }))}
          />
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
            {current().breakdown.map((row) => {
              const share = row.tokens / current().tokens
              return (
                <tr key={row.label}>
                  <td>{row.label}</td>
                  <td>
                    <span data-block-share="">
                      <span data-block-share-track="">
                        <span data-block-share-fill="" style={{ "--block-share": String(share) } as CSSProperties} />
                      </span>
                      <span data-block-mono="" data-block-xs="">{`${Math.round(share * 100)}%`}</span>
                    </span>
                  </td>
                  <td data-block-mono="">{compact(row.tokens)}</td>
                  <td data-block-mono="">{money(row.cost)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
