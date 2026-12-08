import { ContextUsageMeter } from "@/components/ui/context-usage-meter"
const segments = [
  { label: "System", tokens: 12000 },
  { label: "Messages", tokens: 38000 },
  { label: "Tool results", tokens: 18000 },
]

export function Example(props: { capacity?: number } = {}) {
  return (
    <div style={{ width: "min(100%, 20rem)", "min-width": "0" }}>
      <ContextUsageMeter capacity={props.capacity ?? 128000} segments={segments} />
    </div>
  )
}
