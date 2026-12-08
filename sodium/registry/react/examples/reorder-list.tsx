"use client"
import { useState } from "react"
import { ReorderList, type ReorderItem } from "@/components/ui/reorder-list"

export function Example() {
  const [items, setItems] = useState<ReorderItem[]>([
    { id: "review", label: "Review changes", checked: true },
    { id: "test", label: "Run tests" },
    { id: "notes", label: "Write release notes" },
    { id: "publish", label: "Publish release" },
  ])
  return (
    <div style={{ width: "min(100%, 24rem)", display: "grid", gap: "0.75rem" }}>
      <ReorderList label="Release checklist" items={items} onItemsChange={setItems} />
      <span role="status" style={{ color: "var(--sd-muted-fg)", fontSize: "var(--sd-text-xs)" }}>
        {items.map((item) => item.label).join(" → ")}
      </span>
    </div>
  )
}
