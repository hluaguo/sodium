"use client"
import { MorphBar } from "@/components/ui/morph-bar"

const items = [
  { id: "brief", label: "Project brief", detail: "PDF" },
  { id: "notes", label: "Meeting notes", detail: "TXT" },
  { id: "research", label: "Research summary", detail: "PDF" },
  { id: "plan", label: "Release plan", detail: "MD" },
]
export function Example() {
  return (
    <div style={{ width: "min(100%, 36rem)" }}>
      <MorphBar items={items} defaultSelected={["brief", "notes", "research"]} />
    </div>
  )
}
