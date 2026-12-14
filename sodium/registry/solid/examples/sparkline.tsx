import { Sparkline } from "@/components/ui/sparkline"

const requests = [
  2160, 2380, 2280, 2620, 3160, 2800, 2580, 2990, 3120, 2760, 2880, 2810, 3260, 2970, 3500, 3660, 3390, 3680, 4210,
  3980, 3720, 3830, 4120, 4284,
]

export function Example(props: { variant?: "line" | "bar"; area?: boolean; showEnd?: boolean } = {}) {
  return (
    <div style={{ display: "flex", "align-items": "center", "flex-wrap": "wrap", gap: "1.5rem" }}>
      <div style={{ display: "grid", gap: "0.25rem" }}>
        <span style={{ color: "var(--sd-muted-fg)", "font-size": "var(--sd-text-sm)" }}>Requests</span>
        <strong style={{ font: "600 1.75rem/1 var(--sd-font)", "letter-spacing": "-0.04em" }}>4,284</strong>
      </div>
      <Sparkline
        label="Hourly requests, up from 2,160 to 4,284"
        values={requests}
        variant={props.variant}
        area={props.area ?? true}
        showEnd={props.showEnd ?? true}
      />
    </div>
  )
}
