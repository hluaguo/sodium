import { createSignal } from "solid-js"
import { ReorderList, type ReorderItem } from "@/components/ui/reorder-list"

export function Example() {
  const [items, setItems] = createSignal<ReorderItem[]>([
    { id: "review", label: "Review changes", checked: true },
    { id: "test", label: "Run tests" },
    { id: "notes", label: "Write release notes" },
    { id: "publish", label: "Publish release" },
  ])
  return (
    <div style={{ width: "min(100%, 26rem)", "min-width": "0" }}>
      <ReorderList label="Release checklist" items={items()} onItemsChange={setItems} />
    </div>
  )
}
