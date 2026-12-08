import { ActivityHeatmap, type ActivityHeatmapDay } from "@/components/ui/activity-heatmap"

function buildReleaseActivity(): ActivityHeatmapDay[] {
  const endMs = Date.UTC(2026, 10, 30)
  const dayMs = 86_400_000
  const notable: Record<string, Pick<ActivityHeatmapDay, "count" | "summary" | "details">> = {
    "2026-11-18": {
      count: 19,
      summary: "Peak deployment day across core API, edge workers, and search indexers.",
      details: [
        {
          id: "d1",
          label: "api-gateway v4.18.0",
          category: "production",
          value: "99.98% ok",
          time: "16:40",
          tone: "success",
        },
        {
          id: "d2",
          label: "edge-router config sync",
          category: "global",
          value: "12 regions",
          time: "14:15",
          tone: "neutral",
        },
        {
          id: "d3",
          label: "indexer queue backfill",
          category: "workers",
          value: "1 retry",
          time: "11:05",
          tone: "warning",
        },
      ],
    },
    "2026-11-26": {
      count: 14,
      summary: "Scheduled release train with database migration verification.",
      details: [
        {
          id: "d4",
          label: "billing-ledger schema v12",
          category: "database",
          value: "0ms lock",
          time: "15:20",
          tone: "success",
        },
        {
          id: "d5",
          label: "web-app bundle refresh",
          category: "frontend",
          value: "−18 KB",
          time: "10:30",
          tone: "neutral",
        },
      ],
    },
    "2026-11-30": {
      count: 11,
      summary: "End-of-month maintenance rollouts and automated canary checks.",
      details: [
        {
          id: "d6",
          label: "auth-service token rotation",
          category: "security",
          value: "verified",
          time: "17:10",
          tone: "success",
        },
        {
          id: "d7",
          label: "webhook dispatcher v2.9",
          category: "workers",
          value: "42ms p95",
          time: "13:05",
          tone: "neutral",
        },
      ],
    },
  }

  const days: ActivityHeatmapDay[] = []
  for (let offset = 364; offset >= 0; offset--) {
    const ms = endMs - offset * dayMs
    const date = new Date(ms)
    const iso = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`
    const override = notable[iso]
    if (override) {
      days.push({ date: iso, ...override })
      continue
    }
    const dow = date.getUTCDay()
    const wave = (offset * 17 + dow * 11) % 19
    const isWeekend = dow === 0 || dow === 6
    const recentBoost = offset < 90 ? 2 : 0
    const count =
      offset < 6
        ? 5 + (offset % 5)
        : isWeekend
          ? wave > 14
            ? 2 + (wave % 3)
            : 0
          : wave < 3
            ? 0
            : 2 + ((wave + recentBoost) % 12)
    days.push({ date: iso, count })
  }
  return days
}

const activityData = buildReleaseActivity()

export function Example() {
  return (
    <div style={{ width: "min(100%, 48rem)", "min-width": "0" }}>
      <ActivityHeatmap
        title="Release activity"
        unit="deployments"
        unitSingular="deployment"
        data={activityData}
        defaultPeriod="180d"
        defaultSelectedDate="2026-11-18"
      />
    </div>
  )
}
