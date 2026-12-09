import { FlickerGrid } from "@/components/ui/flicker-grid"

export function Example() {
  return (
    <div style={{ width: "min(36rem, calc(100vw - 5rem))", "max-width": "100%" }}>
      <FlickerGrid text="SODIUM" interactive showControls label="Sodium field">
        <h2 style={{ margin: "0", "font-size": "1.25rem" }}>Build with clarity.</h2>
        <p style={{ margin: "4px 0 0" }}>A field of quiet signals.</p>
      </FlickerGrid>
    </div>
  )
}
