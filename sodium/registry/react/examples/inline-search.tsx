import { useState } from "react"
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
  const [query, setQuery] = useState("")
  const matches = () => releases.filter((item) => item.toLowerCase().includes(query.trim().toLowerCase()))
  return (
    <div
      style={{
        display: "grid",
        gap: "0.75rem",
        width: "26rem",
        maxWidth: "100%",
        minWidth: 0,
        gridTemplateColumns: "minmax(0, 1fr)",
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          minWidth: 0,
          alignItems: "center",
          gap: "0.5rem",
          justifyContent: "space-between",
        }}
      >
        <strong style={{ fontSize: "var(--sd-text-sm)" }}>Releases</strong>
        <InlineSearch
          label="release items"
          value={query}
          onValueChange={setQuery}
          matchCount={matches().length}
          totalCount={releases.length}
        />
      </div>
      <ul
        style={{
          display: "grid",
          gap: "0.5rem",
          alignContent: "start",
          minHeight: "calc(6lh + 2.5rem)",
          margin: 0,
          padding: 0,
          listStyle: "none",
          fontSize: "var(--sd-text-sm)",
        }}
      >
        {matches().map((item) => (
          <li key={item}>{item}</li>
        ))}
        {matches().length === 0 ? <li style={{ color: "var(--sd-muted-fg)" }}>No matches</li> : null}
      </ul>
    </div>
  )
}
