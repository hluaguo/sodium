import { distribution } from "@/lib/sodium-distribution"

const timings = distribution([42, 51, 38, 46, 80])
export const median = timings.percentile(50)
export const p95 = timings.percentile(95)
export const buckets = timings.bins(4)
