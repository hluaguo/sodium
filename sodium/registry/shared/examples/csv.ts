import { toCsv } from "@/lib/sodium-csv"

export const report = toCsv([
  ["Route", "Visits"],
  ["Home", 1840],
  ["Docs, examples and guides", 920],
])
