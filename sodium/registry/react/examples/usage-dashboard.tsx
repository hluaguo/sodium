"use client"
import { UsageDashboard, type UsageData, type UsageJob, type UsagePeriod } from "@/components/ui/usage-dashboard"

const prices = { Swift: 9.6, Atlas: 19, Deep: 32 }
type Model = keyof typeof prices
const models: Model[] = ["Swift", "Atlas", "Deep"]

const work: { name: string; model: Model; weekday: number; weekend: number }[] = [
  { name: "Support replies", model: "Swift", weekday: 34, weekend: 21 },
  { name: "Code review", model: "Atlas", weekday: 41, weekend: 6 },
  { name: "Meeting summaries", model: "Atlas", weekday: 17, weekend: 0 },
  { name: "Weekly report", model: "Deep", weekday: 9, weekend: 0 },
]
const busy = [4, 9, 2, 7, 11, 3, 6, 1, 8, 5, 10, 0, 7, 3, 9, 6, 2, 12, 4, 8, 1, 5, 10, 3, 7, 13, 9, 15, 6, 11]

const jobs: UsageJob[] = busy.flatMap((extra, index) => {
  const time = Date.UTC(2026, 10, 7 + index)
  const date = new Date(time).toISOString().slice(0, 10)
  const weekend = [0, 6].includes(new Date(time).getUTCDay())
  const daily = work
    .map(({ name, model, ...tokens }, row) => ({
      date,
      name,
      model,
      tokens: ((weekend ? tokens.weekend : tokens.weekday) + (row < 2 ? extra : 0)) * 1000,
    }))
    .filter((job) => job.tokens > 0)
  return date === "2026-11-21"
    ? [...daily, { date, name: "Re-index the help center", model: "Deep", tokens: 214_000 }]
    : daily
})

const sum = (list: UsageJob[]) => list.reduce((total, job) => total + job.tokens, 0)
const dates = [...new Set(jobs.map((job) => job.date))]

function period(days: number, runs: number, quota: number): UsagePeriod {
  const shown = dates.slice(-days)
  const breakdown = models.map((label) => {
    const tokens = sum(jobs.filter((job) => job.model === label && shown.includes(job.date)))
    return { label, tokens, cost: (tokens / 1_000_000) * prices[label] }
  })
  return {
    tokens: breakdown.reduce((total, row) => total + row.tokens, 0),
    cost: breakdown.reduce((total, row) => total + row.cost, 0),
    runs,
    quota,
    breakdown,
    series: shown.map((date) => {
      const day = jobs.filter((job) => job.date === date)
      return {
        date,
        tokens: sum(day),
        models: Object.fromEntries(models.map((label) => [label, sum(day.filter((job) => job.model === label))])),
      }
    }),
  }
}

const usage: UsageData = {
  "7": period(7, 1284, 1_000_000),
  "30": period(30, 4920, 4_000_000),
  jobs,
  budget: {
    label: "December limit",
    limit: 2_500_000,
    used: sum(jobs.filter((job) => job.date >= "2026-12-01")),
    start: "2026-12-01",
    end: "2027-01-01",
  },
}

export function Example() {
  return <UsageDashboard data={usage} defaultPeriod="30" />
}
