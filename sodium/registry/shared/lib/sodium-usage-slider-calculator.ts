export type BillingCadence = "Monthly" | "Annual"
export type UsageQuote = {
  seats: number
  events: number
  cadence: BillingCadence
  tier: string
  seatCost: number
  eventCost: number
  monthly: number
  total: number
}
export function calculateUsage(seats: number, events: number, cadence: BillingCadence): UsageQuote {
  const factor = cadence === "Annual" ? 0.8 : 1
  const seatCost = Math.round(seats * 12 * factor * 100) / 100
  const eventCost = Math.round((events / 1000) * 0.5 * factor * 100) / 100
  const monthly = Math.round((seatCost + eventCost) * 100) / 100
  const tier = seats <= 5 && events <= 25000 ? "Starter" : seats <= 25 && events <= 150000 ? "Team" : "Scale"
  return {
    seats,
    events,
    cadence,
    tier,
    seatCost,
    eventCost,
    monthly,
    total: Math.round(monthly * (cadence === "Annual" ? 12 : 1) * 100) / 100,
  }
}
