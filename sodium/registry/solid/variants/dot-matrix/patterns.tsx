import { For } from "solid-js"
import { DotMatrix, type DotMatrixPattern } from "@/components/ui/dot-matrix"

const patterns: [DotMatrixPattern, string][] = [
  ["spiral", "Spiral"],
  ["orbit", "Orbit"],
  ["columns", "Columns"],
  ["ripple", "Ripple"],
  ["sweep", "Sweep"],
  ["scan", "Scan"],
]

function Example() {
  return (
    <ul
      style={{
        display: "grid",
        "grid-template-columns": "repeat(3, minmax(0, 6rem))",
        gap: "2rem 1rem",
        margin: "0",
        padding: "0",
        "list-style": "none",
      }}
    >
      <For each={patterns}>
        {(entry) => (
          <li
            style={{
              display: "grid",
              gap: "0.75rem",
              "justify-items": "center",
              color: "var(--sd-muted-fg)",
              "font-size": "var(--sd-text-sm)",
            }}
          >
            <DotMatrix pattern={entry[0]} decorative />
            {entry[1]}
          </li>
        )}
      </For>
    </ul>
  )
}

export { Example }
