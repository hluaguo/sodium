import { scheduleDays, scheduleSummary } from "@/lib/sodium-schedule"

const start = Date.parse("2027-05-12T09:00:00Z")
const minute = 60_000
const talks = [
  { id: "opening", start, end: start + 30 * minute },
  { id: "panel", start: start + 20 * minute, end: start + 60 * minute },
]

export const days = scheduleDays(talks, { timeZone: "Asia/Hong_Kong" })
export const { overlaps, duration } = scheduleSummary(talks, ["opening", "panel"])
