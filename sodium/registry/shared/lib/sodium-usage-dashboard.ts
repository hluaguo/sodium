export type UsageDay = { date: string; tokens: number }

export type UsagePeriod = {
  tokens: number
  cost: number
  runs: number
  quota: number
  series: readonly UsageDay[]
  breakdown: readonly { label: string; tokens: number; cost: number }[]
}
export type UsageData = Record<"7" | "30", UsagePeriod>

export function usageDate(date: string) {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(date))
}

export function usageHistory(series: readonly UsageDay[]) {
  const peak = series.reduce<UsageDay | undefined>(
    (best, day) => (!best || day.tokens > best.tokens ? day : best),
    undefined,
  )
  const ticks = Array.from(
    new Set(
      Array.from({ length: Math.min(4, series.length) }, (_, i) =>
        Math.round((i * (series.length - 1)) / Math.max(1, Math.min(4, series.length) - 1)),
      ),
    ),
  ).map((index) => usageDate(series[index].date))
  return {
    peak,
    peakLabel: peak ? usageDate(peak.date) + " · " + compact(peak.tokens) : "—",
    ticks,
    percent: (tokens: number) => (peak?.tokens ? (tokens / peak.tokens) * 100 : 0),
  }
}

export const compact = (value: number) =>
  new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(value)
export const money = (value: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value)
