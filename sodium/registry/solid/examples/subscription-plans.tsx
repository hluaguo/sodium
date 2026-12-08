import { createSignal } from "solid-js"
import {
  SubscriptionPlans,
  type SubscriptionPlan,
  type PlanFeature,
  type PlanAddOn,
  type PlanSelection,
  type PlanQuote,
} from "@/components/ui/subscription-plans"

const features: PlanFeature[] = [
  { id: "projects", label: "Projects" },
  { id: "members", label: "Members" },
  { id: "history", label: "History" },
  { id: "exports", label: "Exports" },
  { id: "custom", label: "Custom views" },
  { id: "audit", label: "Audit log" },
]
const plans: SubscriptionPlan[] = [
  {
    id: "solo",
    name: "Solo",
    summary: "Independent work",
    price: { monthly: 12, annual: 120 },
    features: { projects: "5", members: "1", history: "30 days", exports: true },
  },
  {
    id: "team",
    name: "Team",
    summary: "Collaborative projects",
    price: { monthly: 29, annual: 288 },
    features: { projects: "Unlimited", members: "10", history: "1 year", exports: true, custom: true },
  },
  {
    id: "studio",
    name: "Studio",
    summary: "Larger workspaces",
    price: { monthly: 59, annual: 588 },
    features: { projects: "Unlimited", members: "30", history: "Unlimited", exports: true, custom: true, audit: true },
  },
]
const addOns: PlanAddOn[] = [
  {
    id: "storage",
    label: "Extra storage",
    description: "100 GB",
    price: { monthly: 8, annual: 80 },
    includedOn: ["studio"],
  },
  { id: "support", label: "Priority support", price: { monthly: 10, annual: 96 }, availableOn: ["team", "studio"] },
]
const initial: PlanSelection = { planId: "solo", cycle: "monthly", addOnIds: [] }

export function Example() {
  const [current, setCurrent] = createSignal(initial)
  const [message, setMessage] = createSignal("")
  function confirm(quote: PlanQuote) {
    setCurrent({ planId: quote.planId, cycle: quote.cycle, addOnIds: quote.addOnIds })
    setMessage(`${quote.planName} plan selected · no charge in this demo`)
  }
  return (
    <div style={{ width: "min(100%, 60rem)", "min-width": "0" }}>
      <SubscriptionPlans
        label="Workspace plan"
        plans={plans}
        features={features}
        addOns={addOns}
        current={current()}
        message={message()}
        onConfirm={confirm}
        terms="Changes apply on your next billing date."
      />
    </div>
  )
}
