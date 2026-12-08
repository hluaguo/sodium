"use client"
import { useState } from "react"
import { Button } from "./button"
import { Slider } from "./slider"
import { AnimatedNumber } from "./animated-number"
import { calculateUsage, type BillingCadence, type UsageQuote } from "@/lib/sodium-usage-slider-calculator"
import "./usage-slider-calculator.css"

function useBlockState<T>(initial: T | (() => T)) {
  const [value, set] = useState(initial)
  return [() => value, set] as const
}

export type { BillingCadence, UsageQuote }
export type UsageSliderCalculatorProps = { onSelectPlan?: (quote: UsageQuote) => void }
const cadences: BillingCadence[] = ["Monthly", "Annual"]
const tiers = ["Starter", "Team", "Scale"]

export function UsageSliderCalculator(props: UsageSliderCalculatorProps = {}) {
  const [seats, setSeats] = useBlockState(8)
  const [events, setEvents] = useBlockState(50000)
  const [cadence, setCadence] = useBlockState<BillingCadence>("Monthly")
  const [selected, setSelected] = useBlockState("")
  const quote = () => calculateUsage(seats(), events(), cadence())
  const money = (amount: number) => amount.toLocaleString("en-US", { style: "currency", currency: "USD" })
  function selectPlan() {
    const result = quote()
    props.onSelectPlan?.(result)
    setSelected(`${result.tier} · ${money(result.total)} / ${result.cadence === "Annual" ? "year" : "month"} selected`)
  }

  return (
    <section data-slot="usage-slider-calculator" aria-label="Usage calculator">
      <header data-usc-head="">
        <h2>Estimate your usage</h2>
        <div data-usc-pills={cadence()} role="group" aria-label="Billing cadence">
          {cadences.map((cycle) => (
            <Button
              key={cycle}
              size="sm"
              variant={cadence() === cycle ? "primary" : "ghost"}
              aria-pressed={cadence() === cycle ? "true" : "false"}
              onClick={() => setCadence(cycle)}
            >
              {cycle}
            </Button>
          ))}
        </div>
      </header>
      <div data-usc-body="">
        <div data-usc-controls="">
          <div data-usc-control="">
            <div data-usc-label="">
              <span>Team seats</span>
              <strong>{seats()}</strong>
            </div>
            <Slider
              aria-label="Team seats"
              thumbLabels={["Team seats"]}
              min={1}
              max={50}
              value={seats()}
              onValueChange={(value) => {
                if (typeof value === "number") setSeats(value)
              }}
            />
            <div data-usc-range="">
              <span>1 seat</span>
              <span>50 seats</span>
            </div>
          </div>
          <div data-usc-control="">
            <div data-usc-label="">
              <span>Monthly events</span>
              <strong>{events().toLocaleString("en-US")}</strong>
            </div>
            <Slider
              aria-label="Monthly events"
              thumbLabels={["Monthly events"]}
              min={5000}
              max={300000}
              step={5000}
              value={events()}
              onValueChange={(value) => {
                if (typeof value === "number") setEvents(value)
              }}
            />
            <div data-usc-range="">
              <span>5k events</span>
              <span>300k events</span>
            </div>
          </div>
          <div data-usc-tiers={quote().tier} aria-label="Recommended tier">
            {tiers.map((tier) => (
              <span key={tier} data-recommended={quote().tier === tier ? "" : undefined}>
                {tier}
              </span>
            ))}
          </div>
        </div>
        <aside data-usc-quote="">
          <p data-usc-caption="">Estimated monthly cost</p>
          <div data-usc-price="">
            <AnimatedNumber
              value={quote().monthly}
              prefix="$"
              fractionDigits={2}
              locale="en-US"
              label="Estimated monthly cost"
            />
          </div>
          <dl>
            <div>
              <dt>Seats</dt>
              <dd>
                <AnimatedNumber
                  value={quote().seatCost}
                  prefix="$"
                  fractionDigits={2}
                  locale="en-US"
                  label="Seat cost"
                />
              </dd>
            </div>
            <div>
              <dt>Events</dt>
              <dd>
                <AnimatedNumber
                  value={quote().eventCost}
                  prefix="$"
                  fractionDigits={2}
                  locale="en-US"
                  label="Event cost"
                />
              </dd>
            </div>
          </dl>
          <p data-usc-caption="">
            {cadence() === "Annual" ? `${money(quote().total)} billed yearly · 20% lower` : "Billed monthly"}
          </p>
          <Button onClick={selectPlan}>Choose {quote().tier} plan</Button>
          {selected() && (
            <p role="status" data-usc-caption="">
              {selected()}
            </p>
          )}
        </aside>
      </div>
    </section>
  )
}
