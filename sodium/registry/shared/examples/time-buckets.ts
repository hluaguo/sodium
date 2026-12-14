import { timeBuckets } from "@/lib/sodium-time-buckets"

const activity = [
  { date: "2026-06-03", total: 9 },
  { date: "2026-06-01", total: 4 },
  { date: "2026-06-03", total: 2 },
]
const { buckets } = timeBuckets(activity, (row) => row.date)
export const points = buckets.map(({ label, rows }) => ({
  label,
  value: rows.length ? rows.reduce((total, row) => total + row.total, 0) : null,
}))
