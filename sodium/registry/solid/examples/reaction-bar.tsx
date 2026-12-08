import { createSignal } from "solid-js"
import { ReactionBar, type Reaction } from "@/components/ui/reaction-bar"

const presets = [
  { id: "star", label: "Star", glyph: "☆" },
  { id: "spark", label: "Spark", glyph: "✧" },
]

export function Example() {
  const [reactions, setReactions] = createSignal<Reaction[]>([
    { id: "like", label: "Like", glyph: "♡", count: 4 },
    { id: "approve", label: "Approve", glyph: "✓", count: 2 },
  ])
  return (
    <div style={{ width: "min(100%, 24rem)", display: "grid", gap: "0.75rem" }}>
      <span style={{ "font-weight": "500" }}>Release 1.4</span>
      <span style={{ color: "var(--sd-muted-fg)", "font-size": "var(--sd-text-sm)" }}>
        Faster startup and improved keyboard navigation.
      </span>
      <ReactionBar reactions={reactions()} presets={presets} onReactionsChange={setReactions} />
    </div>
  )
}
