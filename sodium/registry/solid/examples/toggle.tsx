import { Toggle, ToggleGroup } from "@/components/ui/toggle"

const icon = (d: string) => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d={d} />
  </svg>
)

function Example() {
  return (
    <div style={{ display: "flex", gap: "1rem", "align-items": "center" }}>
      <ToggleGroup aria-label="Text alignment" defaultValue={["left"]}>
        <Toggle value="left" aria-label="Align left">
          {icon("M2.5 4h11M2.5 8h7M2.5 12h9")}
        </Toggle>
        <Toggle value="center" aria-label="Align center">
          {icon("M2.5 4h11M4.5 8h7M3.5 12h9")}
        </Toggle>
        <Toggle value="right" aria-label="Align right">
          {icon("M2.5 4h11M6.5 8h7M4.5 12h9")}
        </Toggle>
      </ToggleGroup>
      <Toggle variant="outline" aria-label="Bold">
        <strong>B</strong>
      </Toggle>
    </div>
  )
}

export { Example }
