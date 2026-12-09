import { createSignal } from "solid-js"
import { BorderGlowCard, BorderGlowGroup } from "@/components/ui/border-glow"
import { Button } from "@/components/ui/button"
export function Example() {
  const [trace, setTrace] = createSignal(0)
  return (
    <div style={{ width: "min(100%, 24rem, calc(100vw - 5.5rem))" }}>
      <BorderGlowGroup
        label="Single glow card"
        style={{
          "--sd-glow-strength": 0.55,
          "--sd-glow-spread": "12px",
          "--sd-glow-reach": "64px",
          "--sd-glow-halo-opacity": 0.16,
        }}
        traceCard="release"
        traceKey={trace()}
      >
        <BorderGlowCard id="release">
          <strong>Release notes</strong>
          <span>Review the latest component changes.</span>
          <Button variant="outline" onClick={() => setTrace((n) => n + 1)}>
            Trace release card
          </Button>
        </BorderGlowCard>
      </BorderGlowGroup>
    </div>
  )
}
