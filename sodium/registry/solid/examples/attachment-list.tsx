import { createSignal } from "solid-js"
import { AttachmentList } from "@/components/ui/attachment-list"
import { Button } from "@/components/ui/button"

const sample = [
  { id: "doc", name: "brief.md", size: "4 KB" },
  { id: "image", name: "cover.png", size: "1.8 MB" },
  { id: "data", name: "metrics.csv", size: "82 KB" },
]

export function Example(props: { removable?: boolean } = {}) {
  const [items, setItems] = createSignal(sample)
  const remove = (id: string) => setItems((list) => list.filter((item) => item.id !== id))
  return (
    <div style={{ display: "grid", gap: "0.75rem", "justify-items": "center", "max-width": "100%" }}>
      <AttachmentList items={items()} onRemove={props.removable === false ? undefined : remove} />
      {items().length < sample.length ? (
        <Button size="sm" variant="ghost" onClick={() => setItems(sample)}>
          Restore files
        </Button>
      ) : null}
    </div>
  )
}
