import { summarizeColumn, matchesColumn } from "@/lib/sodium-column-summary"

const times = ["18", "24", null, "18", "32"]
const summary = summarizeColumn(times)
export const median = summary.numbers?.percentile(50)
export const missing = times.filter((time) => matchesColumn(time, { kind: "empty" }))
