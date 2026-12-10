"use client"
import { UsageDashboard, type UsageData } from "@/components/ui/usage-dashboard"

// One dated daily series; each period is a trailing slice of the same history.
const dailyUsage = [
  61, 75, 83, 68, 92, 84, 58, 67, 102, 94, 87, 78, 95, 72, 310, 105, 98, 81, 66, 94, 82, 79, 125, 82, 90, 96, 102, 108,
  88, 118,
].map((tokens, index) => ({
  date: new Date(Date.UTC(2026, 10, 7 + index)).toISOString().slice(0, 10),
  tokens: tokens * 1000,
}))

const usage: UsageData = {
  "7": {
    tokens: 684000,
    cost: 12.48,
    runs: 1284,
    quota: 1000000,
    series: dailyUsage.slice(-7),
    breakdown: [
      { label: "Swift", tokens: 220000, cost: 2.12 },
      { label: "Atlas", tokens: 352000, cost: 6.72 },
      { label: "Deep", tokens: 112000, cost: 3.64 },
    ],
  },
  "30": {
    tokens: 2840000,
    cost: 49.62,
    runs: 4920,
    quota: 4000000,
    series: dailyUsage,
    breakdown: [
      { label: "Swift", tokens: 940000, cost: 8.4 },
      { label: "Atlas", tokens: 1500000, cost: 29.22 },
      { label: "Deep", tokens: 400000, cost: 12.0 },
    ],
  },
}

export function Example() {
  return <UsageDashboard data={usage} />
}
