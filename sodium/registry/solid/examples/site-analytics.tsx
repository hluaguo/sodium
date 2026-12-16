import { SiteAnalytics, type TrafficRow } from "@/components/ui/site-analytics"

const pages = [
  ["/", 84, 2.6, 0.021],
  ["/docs", 65, 3.7, 0.017],
  ["/studio", 42, 2.8, 0.054],
  ["/templates", 36, 3.1, 0.039],
  ["/pricing", 27, 1.9, 0.094],
  ["/blocks", 23, 2.7, 0.032],
  ["/blog", 19, 1.5, 0.009],
  ["/changelog", 11, 1.8, 0.014],
] as const
const sources = [
  ["Search", 1.24, 0.9],
  ["Direct", 0.95, 1.05],
  ["Newsletter", 0.65, 1.55],
  ["GitHub", 0.52, 1.18],
  ["Community", 0.38, 1.12],
  ["Referrals", 0.28, 0.95],
  ["Social", 0.21, 0.68],
] as const

const rows: TrafficRow[] = []
for (let day = 0; day < 84; day++) {
  const date = new Date(Date.UTC(2026, 8, 8 + day)).toISOString().slice(0, 10)
  const weekday = [1.12, 1.2, 1.08, 0.96, 0.68, 0.52, 1.07][day % 7]
  const growth = (1 + day / 125) * (1 + 0.1 * Math.cos(day * 0.62))
  const launch = day === 65 || day === 79 ? 1.48 : day === 66 || day === 80 ? 1.25 : 1
  for (const [p, [page, audience, depth, rate]] of pages.entries()) {
    for (const [s, [source, reach, intent]] of sources.entries()) {
      const campaign =
        source === "Newsletter"
          ? (day % 7 === 2 ? 2.8 : 1) * (page === "/templates" || page === "/studio" ? 2 : 1)
          : source === "GitHub" && (page === "/docs" || page === "/blocks")
            ? 2.5
            : source === "Social" && page === "/blog"
              ? 3
              : 1
      const noise = 1 + 0.22 * Math.sin(day * 1.7 + p * 3 + s) + 0.1 * Math.cos(day * 0.85 + s)
      const visits = Math.round(audience * reach * weekday * growth * noise * campaign * launch)
      const views = Math.round(visits * depth * (1 + 0.14 * Math.cos(day / 2)))
      const conversions = Math.round(visits * rate * intent * (1 + 0.24 * Math.sin(day / 2 + s)))
      rows.push({ date, page, source, visits, views, conversions })
    }
  }
}

export function Example(props: { headingLevel?: 1 | 2 | 3 } = {}) {
  return <SiteAnalytics headingLevel={props.headingLevel} title="Site analytics" rows={rows} />
}
