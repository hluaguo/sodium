import type { CSSProperties } from "react"
import { CursorSpotlight } from "@/components/ui/cursor-spotlight"

const tiles = [
  { id: "storage", title: "Storage", value: "24 GB", detail: "Total used storage across all volumes." },
  { id: "memory", title: "Memory", value: "62%", detail: "Memory currently allocated." },
]

export function Example() {
  return (
    <div
      style={
        {
          width: "min(100%, 36rem)",
          "--sd-cursor-spotlight-size": "14rem",
          "--sd-cursor-spotlight-strength": "0.06",
        } as CSSProperties
      }
    >
      <CursorSpotlight title="Resource usage" tiles={tiles} />
    </div>
  )
}
