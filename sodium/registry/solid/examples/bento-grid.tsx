import { createSignal, For } from "solid-js"
import { BentoGrid, type BentoGridItem, type BentoGridProps } from "@/components/ui/bento-grid"
import { Button } from "@/components/ui/button"

const filters = ["All", "Core", "Signals"] as const
type Filter = (typeof filters)[number]
const caption = { color: "var(--sd-muted-fg)", "font-size": "var(--sd-text-xs)", "font-weight": "500" }
const metric = { "font-family": "var(--sd-font-mono)", "font-size": "1.5rem", "line-height": "1.25" }

function Metric(props: { title: string; value: string }) {
  return (
    <div style={{ display: "grid", gap: ".25rem" }}>
      <span style={caption}>{props.title}</span>
      <strong style={metric}>{props.value}</strong>
    </div>
  )
}

export function Example(props: Pick<BentoGridProps, "columns" | "gap"> = {}) {
  const [filter, setFilter] = createSignal<Filter>("All")
  const [timeline, setTimeline] = createSignal(true)
  const modules: (BentoGridItem & { groups: Filter[] })[] = [
    {
      id: "workers",
      groups: ["Core"],
      label: "Workers online",
      content: <Metric title="Workers online" value="24 / 24" />,
    },
    {
      id: "activity",
      groups: ["Core"],
      shape: "tall",
      label: "Release activity",
      content: (
        <div style={{ display: "grid", gap: ".75rem" }}>
          <span style={caption}>Release activity</span>
          <div>
            <strong>Deployed</strong>
            <br />
            <time style={caption}>09:42 UTC</time>
          </div>
          <div>
            <strong>Checks passed</strong>
            <br />
            <time style={caption}>09:38 UTC</time>
          </div>
          <div>
            <strong>Build queued</strong>
            <br />
            <time style={caption}>09:36 UTC</time>
          </div>
        </div>
      ),
    },
    { id: "deploys", groups: ["Core"], label: "Deploys today", content: <Metric title="Deploys today" value="12" /> },
    {
      id: "throughput",
      groups: ["Core", "Signals"],
      shape: "wide",
      label: "Throughput",
      content: (
        <div>
          <Metric title="Throughput" value="840 req/s" />
          <svg
            style={{ display: "block" }}
            viewBox="0 0 240 20"
            preserveAspectRatio="none"
            width="100%"
            height="20"
            aria-hidden="true"
          >
            <path
              d="M0 17 L20 14 40 16 60 9 80 13 100 8 120 10 140 4 160 8 180 3 200 6 220 2 240 4"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              vector-effect="non-scaling-stroke"
            />
          </svg>
        </div>
      ),
    },
    { id: "latency", groups: ["Signals"], label: "P95 latency", content: <Metric title="P95 latency" value="48 ms" /> },
    { id: "errors", groups: ["Signals"], label: "Error rate", content: <Metric title="Error rate" value="0.02%" /> },
  ]
  const visible = () =>
    modules.filter(
      (item) => (filter() === "All" || item.groups.includes(filter())) && (timeline() || item.id !== "activity"),
    )
  return (
    <div style={{ width: "52rem", "max-width": "100%", "min-width": 0, display: "grid", gap: ".75rem" }}>
      <div role="group" aria-label="Workspace modules" style={{ display: "flex", "flex-wrap": "wrap", gap: ".25rem" }}>
        <For each={filters}>
          {(name) => (
            <Button
              size="sm"
              variant={filter() === name ? "secondary" : "ghost"}
              aria-pressed={filter() === name ? "true" : "false"}
              onClick={() => setFilter(name)}
            >
              {name}
            </Button>
          )}
        </For>
        <Button
          size="sm"
          variant="ghost"
          aria-pressed={timeline() ? "true" : "false"}
          onClick={() => setTimeline((value) => !value)}
        >
          Toggle timeline
        </Button>
      </div>
      <div data-sd-bento-viewport="">
        <BentoGrid
          label="Workspace telemetry"
          items={visible()}
          columns={props.columns}
          gap={props.gap}
          rowHeight={120}
        />
      </div>
    </div>
  )
}
