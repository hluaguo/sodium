import { createSignal } from "solid-js"
import { PerspectiveGrid } from "@/components/ui/perspective-grid"
import { Button } from "@/components/ui/button"

export function Example() {
  const [paused, setPaused] = createSignal(false)
  return (
    <div style={{ width: "min(100%, 40rem, calc(100vw - 5.5rem))", display: "grid", gap: "1rem" }}>
      <PerspectiveGrid
        label="Perspective stage"
        paused={paused()}
        onPausedChange={setPaused}
        style={{ "--sd-perspective-strength": 0.48 }}
      >
        <div
          style={{
            display: "grid",
            "justify-items": "center",
            "text-align": "center",
            padding: "1.5rem 0",
            gap: "1rem",
          }}
        >
          <h2
            data-slot="perspective-heading"
            style={{ margin: 0, "font-size": "clamp(1.5rem, 5vw, 2.25rem)", "font-weight": 650 }}
          >
            Grid plane
          </h2>
          <Button style={{ width: "7rem" }} onClick={() => setPaused((p) => !p)}>
            {paused() ? "Play grid" : "Pause grid"}
          </Button>
        </div>
      </PerspectiveGrid>
    </div>
  )
}
