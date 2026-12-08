import { createSignal } from "solid-js"
import { TagInput } from "@/components/ui/tag-input"

export function Example() {
  const [tags, setTags] = createSignal(["motion", "tokens"])
  return (
    <div style={{ display: "grid", gap: "0.5rem", width: "min(100%, 24rem)" }}>
      <span style={{ "font-size": "var(--sd-text-sm)", color: "var(--sd-muted-fg)" }}>Release labels</span>
      <TagInput label="Release labels" value={tags()} onValueChange={setTags} maxTags={6} />
      <span
        aria-live="polite"
        style={{ "font-family": "var(--sd-font-mono)", "font-size": "var(--sd-text-xs)", color: "var(--sd-muted-fg)" }}
      >
        {tags().length} / 6
      </span>
    </div>
  )
}
