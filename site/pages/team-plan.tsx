import { createSignal } from "solid-js"
import { AnimatedNumber } from "@/components/ui/animated-number"
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control"
import { Slider } from "@/components/ui/slider"

export function TeamPlan() {
  const [seats, setSeats] = createSignal(12)
  const [billing, setBilling] = createSignal("yearly")
  const price = () => (billing() === "yearly" ? 8 : 10)

  return (
    <div class="team-plan">
      <SegmentedControl aria-label="Billing" value={billing()} onValueChange={(next) => next && setBilling(next)}>
        <SegmentedControlItem value="monthly">Monthly</SegmentedControlItem>
        <SegmentedControlItem value="yearly">Yearly</SegmentedControlItem>
      </SegmentedControl>
      <Slider label="Seats" min={1} max={60} value={seats()} onValueChange={(next) => setSeats(Number(next))} />
      <p>
        {seats()} × ${price()} a month
      </p>
      <AnimatedNumber label="Monthly total" prefix="$" value={seats() * price()} />
    </div>
  )
}
