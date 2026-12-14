import { SiteAnalytics, type TrafficRow } from "@/components/ui/site-analytics"

const pages = ["/", "/docs", "/studio", "/pricing", "/blog", "/about"]
const sources = ["Search", "Direct", "Newsletter", "Community", "Referrals", "Social"]
const rows: TrafficRow[] = []
for (let day = 0; day < 84; day++) {
  const date = new Date(Date.UTC(2026, 8, 8 + day)).toISOString().slice(0, 10)
  const weekday = [1.06, 1.15, 1.23, 1.08, 0.72, 0.63, 0.95][day % 7]
  for (const [p, page] of pages.entries()) {
    for (const [s, source] of sources.entries()) {
      const weight = [82, 64, 39, 28, 16, 9][p] * [1.2, 0.94, 0.72, 0.46, 0.26, 0.18][s]
      const launch = day === 67 || day === 68 || day === 79 ? 1.55 : 1
      const campaign = s === 2 && day % 7 === 2 ? 2.7 : s === 3 && day > 58 ? 1.8 : 1
      const noise = 1 + 0.22 * Math.sin(day * 1.7 + p * 3 + s) + 0.1 * Math.cos(day * 0.85 + s)
      const visits = Math.round(weight * weekday * (1 + day / 125) * noise * campaign * launch)
      const views = Math.round(visits * (2.1 + 0.22 * p + 0.24 * Math.cos(day / 3)))
      const conversions = Math.round(
        visits * (0.012 + 0.005 * s + (p === 3 ? 0.064 : 0.006) + 0.006 * Math.cos(day / 2 + s)),
      )
      rows.push({ date, page, source, visits, views, conversions })
    }
  }
}

export function Example(props: { headingLevel?: 1 | 2 | 3 } = {}) {
  return <SiteAnalytics headingLevel={props.headingLevel} title="Site analytics" rows={rows} />
}
