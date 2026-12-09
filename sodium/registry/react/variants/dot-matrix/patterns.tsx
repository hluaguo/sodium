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
        gridTemplateColumns: "repeat(3, minmax(0, 6rem))",
        gap: "2rem 1rem",
        margin: 0,
        padding: 0,
        listStyle: "none",
      }}
    >
      {patterns.map(([pattern, title]) => (
        <li
          key={pattern}
          style={{
            display: "grid",
            gap: "0.75rem",
            justifyItems: "center",
            color: "var(--sd-muted-fg)",
            fontSize: "var(--sd-text-sm)",
          }}
        >
          <DotMatrix pattern={pattern} decorative />
          {title}
        </li>
      ))}
    </ul>
  )
}

export { Example }
