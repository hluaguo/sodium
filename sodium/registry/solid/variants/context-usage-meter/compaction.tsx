import { ContextUsageMeter } from "@/components/ui/context-usage-meter"

const before = [
  { label: "System", tokens: 12000 },
  { label: "Messages", tokens: 62000 },
  { label: "Tool results", tokens: 28000 },
  { label: "Attachments", tokens: 10000 },
]
const after = [
  { label: "System", tokens: 12000 },
  { label: "Messages", tokens: 16000 },
  { label: "Tool results", tokens: 14000 },
  { label: "Summary", tokens: 8000 },
]

export function Example() {
  return (
    <div style={{ width: "min(100%, 24rem)", "min-width": "0" }}>
      <ContextUsageMeter capacity={128000} segments={after} previousSegments={before} />
    </div>
  )
}
