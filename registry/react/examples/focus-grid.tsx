"use client"
import { FocusGrid } from "@/components/ui/focus-grid"

const specimens = [
  {
    id: "quartz",
    label: "Quartz",
    metric: "84.6",
    unit: "g",
    code: "QZ–01",
    summary: "A clear six-sided crystal with a chipped termination.",
  },
  {
    id: "pyrite",
    label: "Pyrite",
    metric: "126.2",
    unit: "g",
    code: "PY–02",
    summary: "Three interlocking cubes with fine striations across their faces.",
  },
  {
    id: "calcite",
    label: "Calcite",
    metric: "52.8",
    unit: "g",
    code: "CA–03",
    summary: "A transparent cleavage fragment that doubles the lines beneath it.",
  },
  {
    id: "fluorite",
    label: "Fluorite",
    metric: "97.4",
    unit: "g",
    code: "FL–04",
    summary: "A cubic crystal with narrow bands visible beneath the surface.",
  },
  {
    id: "hematite",
    label: "Hematite",
    metric: "153.0",
    unit: "g",
    code: "HE–05",
    summary: "A dense cluster of rounded lobes with a metallic luster.",
  },
  {
    id: "gypsum",
    label: "Gypsum",
    metric: "38.5",
    unit: "g",
    code: "GY–06",
    summary: "Thin translucent blades intersect along the edge of the specimen.",
  },
]

export function Example() {
  return (
    <div style={{ width: "min(100%, 44rem)" }}>
      <FocusGrid title="Mineral specimens" items={specimens} />
    </div>
  )
}
