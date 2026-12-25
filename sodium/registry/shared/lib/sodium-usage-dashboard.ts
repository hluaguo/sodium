export type UsageDay = { date: string; tokens: number; models?: Record<string, number> }

export type UsagePeriod = {
  tokens: number
  cost: number
  runs: number
  quota: number
  series: readonly UsageDay[]
  breakdown: readonly { label: string; tokens: number; cost: number }[]
}
export type UsageJob = { date: string; name: string; model: string; tokens: number }
export type UsageBudget = { label: string; limit: number; used: number; start: string; end: string }
export type UsageData = Record<"7" | "30", UsagePeriod> & { jobs?: readonly UsageJob[]; budget?: UsageBudget }

const DAY = 86_400_000

export function usageDate(date: string | number) {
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
  const lines = scaleLines(peak?.tokens ?? 0)
  const top = lines.at(-1) ?? 0
  return {
    peak,
    ticks,
    lines: lines.map((value) => ({ value, label: compact(value), position: value / top })),
    percent: (tokens: number) => (top ? (tokens / top) * 100 : 0),
  }
}

export function scaleLines(max: number) {
  if (max <= 0) return []
  const rough = max / 3
  const unit = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 2.5, 5, 10].map((size) => size * unit).find((size) => size >= rough)!
  return Array.from({ length: Math.ceil(max / step) }, (_, index) => (index + 1) * step)
}

export function daySegments(day: UsageDay, breakdown: UsagePeriod["breakdown"]) {
  if (!day.models) return [{ tone: 0, share: 1 }]
  return breakdown
    .map((row, tone) => ({ tone, share: day.tokens ? (day.models![row.label] ?? 0) / day.tokens : 0 }))
    .filter((segment) => segment.share > 0)
}

export function largestJobs(jobs: readonly UsageJob[], series: readonly UsageDay[], date?: string) {
  const days = new Set(date ? [date] : series.map((day) => day.date))
  const totals = new Map<string, UsageJob>()
  for (const job of jobs) {
    if (!days.has(job.date)) continue
    const known = totals.get(job.name)
    totals.set(job.name, { ...job, tokens: job.tokens + (known?.tokens ?? 0) })
  }
  return [...totals.values()].sort((a, b) => b.tokens - a.tokens).slice(0, 5)
}

export function usageLimit(data: UsageData, period: "7" | "30") {
  const { budget } = data
  if (!budget) {
    const { quota, tokens } = data[period]
    return quota > 0
      ? { label: `${period}-day limit`, limit: quota, used: tokens, note: leftNote(quota - tokens), late: false }
      : null
  }
  const last = Date.parse(data[period].series.at(-1)?.date ?? budget.start)
  const pace = budget.used / Math.max(1, (last - Date.parse(budget.start)) / DAY + 1)
  const out = last + ((budget.limit - budget.used) / pace) * DAY
  const end = Date.parse(budget.end)
  const late = pace > 0 && out < end
  return {
    label: budget.label,
    limit: budget.limit,
    used: budget.used,
    late,
    note:
      budget.used >= budget.limit
        ? `The limit is used up. It resets on ${usageDate(end)}.`
        : late
          ? `At this pace it runs out on ${usageDate(out)}. It resets on ${usageDate(end)}.`
          : `At this pace it lasts until it resets on ${usageDate(end)}.`,
  }
}

const leftNote = (left: number) => (left > 0 ? `${compact(left)} tokens left` : "The limit is used up.")

export function dayStep(series: readonly UsageDay[], date: string, key: string) {
  const index = series.findIndex((day) => day.date === date)
  const target = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: series.length - 1 }[key]
  return target === undefined ? undefined : series[Math.max(0, Math.min(series.length - 1, target))]?.date
}

export const compact = (value: number) =>
  new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(value)
export const money = (value: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value)
