import { For } from "solid-js"
import { StatusGlyph, type GlyphStatus } from "@/components/ui/status-glyph"

const statuses: [GlyphStatus, string][] = [
  ["running", "Running"],
  ["pending", "Pending"],
  ["waiting", "Needs you"],
  ["complete", "Complete"],
  ["error", "Failed"],
  ["skipped", "Skipped"],
]

export function Example(props: { status?: GlyphStatus } = {}) {
  const active = () => props.status ?? "running"
  const ordered = () => {
    const index = Math.max(
      0,
      statuses.findIndex(([status]) => status === active()),
    )
    return statuses.map((status, i) => (i === 0 ? statuses[index] : i === index ? statuses[0] : status))
  }
  const slots = [0, 1, 2, 3, 4, 5]
  return (
    <ul
      style={{
        display: "grid",
        "grid-template-columns": "repeat(2, minmax(0, 1fr))",
        gap: "0.75rem 1rem",
        margin: "0",
        padding: "0",
        "list-style": "none",
        "font-size": "var(--sd-text-sm)",
        width: "min(100%, 18rem)",
      }}
    >
      <For each={slots}>
        {(index) => (
          <li
            style={{
              display: "flex",
              "align-items": "center",
              gap: "0.5rem",
              "font-weight": index === 0 ? "600" : "400",
            }}
            aria-current={index === 0 ? "true" : undefined}
          >
            <StatusGlyph status={ordered()[index][0]} />
            {ordered()[index][1]}
          </li>
        )}
      </For>
    </ul>
  )
}
