import { Aurora } from "@/components/ui/aurora"
import { Button } from "@/components/ui/button"
export function Example() {
  return (
    <div style={{ width: "min(100%, 24rem, calc(100vw - 5.5rem))" }}>
      <Aurora
        edge="top-end"
        intensity="medium"
        label="Ambient collection card"
        style={{ "--sd-aurora-strength": 0.16, "--sd-aurora-travel": "12%", "--sd-aurora-speed": 24 }}
      >
        <div style={{ display: "grid", gap: "0.75rem" }}>
          <strong style={{ "font-size": "1.125rem" }}>Motion collection</strong>
          <span>Explore expressive components.</span>
          <Button variant="outline">Browse motion collection</Button>
        </div>
      </Aurora>
    </div>
  )
}
