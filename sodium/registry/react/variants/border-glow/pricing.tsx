import { BorderGlowCard, BorderGlowGroup } from "@/components/ui/border-glow"
import { Button } from "@/components/ui/button"
export function Example() {
  return (
    <div style={{ width: "min(100%, 58rem, calc(100vw - 5.5rem))" }}>
      <BorderGlowGroup label="Plan cards">
        <BorderGlowCard id="starter">
          <strong>Starter</strong>
          <span>Free</span>
          <Button variant="outline" aria-label="Choose Starter">
            Choose
          </Button>
        </BorderGlowCard>
        <BorderGlowCard id="team" trace>
          <strong>Team</strong>
          <span>$24 / month</span>
          <Button aria-label="Choose Team">Choose</Button>
        </BorderGlowCard>
        <BorderGlowCard id="studio">
          <strong>Studio</strong>
          <span>$48 / month</span>
          <Button variant="outline" aria-label="Choose Studio">
            Choose
          </Button>
        </BorderGlowCard>
      </BorderGlowGroup>
    </div>
  )
}
