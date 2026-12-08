import {
  Waterfall,
  WaterfallAxis,
  WaterfallBar,
  WaterfallColumnHeader,
  WaterfallHeaderRow,
  WaterfallIndicator,
  WaterfallRow,
  WaterfallRowHeader,
  type WaterfallData,
} from "@/components/ui/waterfall"
import { For } from "solid-js"

const spans: WaterfallData = [
  { value: "plan", label: "Plan request", start: 0, duration: 240 },
  {
    value: "retrieve",
    label: "Retrieve context",
    start: 240,
    duration: 640,
    children: [
      { value: "index", label: "Search index", start: 280, duration: 250 },
      { value: "read", label: "Read documents", start: 540, duration: 290 },
    ],
  },
  { value: "compose", label: "Compose response", start: 940, duration: 530 },
  { value: "finish", label: "Finalize", start: 1470, duration: 130 },
]
const rows = spans.flatMap((span) => [span, ...(span.children ?? [])])

function Example(props: { zoom?: "overview" | "detail" } = {}) {
  return (
    <div style={{ width: "min(100%, 28rem)", "min-width": "0" }}>
      <Waterfall
        aria-label="Agent run"
        items={spans}
        defaultExpanded={["retrieve"]}
        range={props.zoom === "detail" ? [0, 800] : [0, 1600]}
      >
        <WaterfallHeaderRow>
          <WaterfallColumnHeader>Execution step</WaterfallColumnHeader>
          <WaterfallColumnHeader aria-label="Elapsed time">
            <WaterfallAxis maxTicks={4} />
          </WaterfallColumnHeader>
        </WaterfallHeaderRow>
        <For each={rows}>
          {(span) => (
            <WaterfallRow value={span.value}>
              <WaterfallRowHeader>
                {span.children?.length ? <WaterfallIndicator /> : null}
                {span.label}
              </WaterfallRowHeader>
              <WaterfallBar />
            </WaterfallRow>
          )}
        </For>
      </Waterfall>
    </div>
  )
}

export { Example }
