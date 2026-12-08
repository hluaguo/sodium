"use client"
import { CollapsibleStack } from "@/components/ui/collapsible-stack"

const alerts = [
  { id: "review", title: "Review requested", detail: "Release checklist is ready." },
  { id: "build", title: "Build completed", detail: "All checks passed." },
  { id: "report", title: "Weekly report", detail: "Workspace activity is available." },
  { id: "backup", title: "Backup complete", detail: "Latest snapshot saved." },
]

export function Example() {
  return (
    <div style={{ width: "min(100%, 24rem)" }}>
      <CollapsibleStack items={alerts} label="Workspace alerts" />
    </div>
  )
}
