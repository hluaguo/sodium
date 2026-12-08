import { createSignal, For } from "solid-js"
import { InlineSearch } from "@/components/ui/inline-search"

const releases = [
  "Motion tokens",
  "Focus rings",
  "Motion presets",
  "Keyboard shortcuts",
  "Motion guidelines",
  "Registry exports",
]

export function Example() {
  const [query, setQuery] = createSignal("")
  const matches = () => releases.filter((item) => item.toLowerCase().includes(query().trim().toLowerCase()))
  return (
    <div
      style={{
        display: "grid",
        gap: "0.75rem",
        width: "26rem",
        "max-width": "100%",
        "min-width": 0,
        "grid-template-columns": "minmax(0, 1fr)",
      }}
    >
      <div
        style={{
          display: "flex",
          "flex-wrap": "wrap",
          "min-width": 0,
          "align-items": "center",
          gap: "0.5rem",
          "justify-content": "space-between",
        }}
      >
        <strong style={{ "font-size": "var(--sd-text-sm)" }}>Releases</strong>
        <InlineSearch
          label="release items"
          value={query()}
          onValueChange={setQuery}
          matchCount={matches().length}
          totalCount={releases.length}
        />
      </div>
      <ul
        style={{
          display: "grid",
          gap: "0.5rem",
          "align-content": "start",
          "min-height": "calc(6lh + 2.5rem)",
          margin: 0,
          padding: 0,
          "list-style": "none",
          "font-size": "var(--sd-text-sm)",
        }}
      >
        <For each={matches()}>{(item) => <li>{item}</li>}</For>
        {matches().length === 0 ? <li style={{ color: "var(--sd-muted-fg)" }}>No matches</li> : null}
      </ul>
    </div>
  )
}
