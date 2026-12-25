import { CollapsibleStack, type StackItem } from "@/components/ui/collapsible-stack"

const alerts: StackItem[] = [
  {
    id: "review",
    title: "Review requested",
    detail: "Maya wants a second look at the release notes.",
    time: "2 min",
    action: "Review",
  },
  {
    id: "build",
    title: "Build failed",
    detail: "Two checks failed on main.",
    time: "14 min",
    tone: "danger",
    action: "Open log",
  },
  { id: "report", title: "Weekly report", detail: "Last week’s activity is ready to read.", time: "1 h" },
  { id: "backup", title: "Backup finished", detail: "The latest snapshot is saved.", time: "3 h", tone: "success" },
]

export function Example() {
  return (
    <div style={{ width: "min(100%, 26rem)" }}>
      <CollapsibleStack items={alerts} label="Workspace alerts" />
    </div>
  )
}
