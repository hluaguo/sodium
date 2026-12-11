export type BillingCycle = "monthly" | "annual"
export type PlanPrice = { monthly: number; annual: number }
export type PlanFeature = { id: string; label: string }
export type SubscriptionPlan = {
  id: string
  name: string
  summary?: string
  price: PlanPrice
  features: Readonly<Record<string, true | string>>
}
export type PlanAddOn = {
  id: string
  label: string
  description?: string
  price: PlanPrice
  availableOn?: readonly string[]
  includedOn?: readonly string[]
}
export type PlanSelection = { planId: string; cycle: BillingCycle; addOnIds: readonly string[] }
export type PlanLine = { id: string; label: string; amount: number }
export type PlanChange = "new" | "upgrade" | "downgrade" | "switch" | "none"
export type PlanQuote = PlanSelection & {
  planName: string
  lines: PlanLine[]
  total: number
  perMonth: number
  annualSavings: number
  currentPerMonth?: number
  change: PlanChange
}

export type SubscriptionPlansProps = {
  plans: readonly SubscriptionPlan[]
  features: readonly PlanFeature[]
  addOns?: readonly PlanAddOn[]
  current?: PlanSelection
  value?: PlanSelection
  defaultValue?: PlanSelection
  onValueChange?: (selection: PlanSelection) => void
  onConfirm?: (quote: PlanQuote) => unknown
  terms?: string
  message?: string
  currency?: string
  locale?: string
  label?: string
}

const cents = (value: number) => Math.round(value * 100)
const round = (value: number) => cents(value) / 100

export const planCycles = [
  { value: "monthly", label: "Monthly" },
  { value: "annual", label: "Annual" },
] as const satisfies readonly { value: BillingCycle; label: string }[]

export function planDefault(plans: readonly SubscriptionPlan[], current?: PlanSelection): PlanSelection {
  return current ?? { planId: plans[0]?.id ?? "", cycle: "monthly", addOnIds: [] }
}
export function planPerMonth(price: PlanPrice, cycle: BillingCycle) {
  return round(cycle === "annual" ? price.annual / 12 : price.monthly)
}
export function planAnnualSavings(price: PlanPrice) {
  return round(Math.max(0, price.monthly * 12 - price.annual))
}
export function planAddOnStatus(addOn: PlanAddOn, planId: string): "available" | "included" | "unavailable" {
  if (addOn.includedOn?.includes(planId)) return "included"
  if (addOn.availableOn && !addOn.availableOn.includes(planId)) return "unavailable"
  return "available"
}
export function planChargedAddOns(addOns: readonly PlanAddOn[], selection: PlanSelection) {
  return addOns.filter(
    (addOn) => selection.addOnIds.includes(addOn.id) && planAddOnStatus(addOn, selection.planId) === "available",
  )
}
function monthlyCost(plans: readonly SubscriptionPlan[], addOns: readonly PlanAddOn[], selection: PlanSelection) {
  const plan = plans.find((item) => item.id === selection.planId)
  if (!plan) return 0
  const total =
    [plan, ...planChargedAddOns(addOns, selection)].reduce((sum, item) => sum + cents(item.price[selection.cycle]), 0) /
    100
  return round(selection.cycle === "annual" ? total / 12 : total)
}
export function planSame(
  plans: readonly SubscriptionPlan[],
  addOns: readonly PlanAddOn[],
  a: PlanSelection,
  b?: PlanSelection,
) {
  if (!b || a.planId !== b.planId || a.cycle !== b.cycle) return false
  const ids = (selection: PlanSelection) =>
    planChargedAddOns(addOns, selection)
      .map((addOn) => addOn.id)
      .sort()
      .join()
  return ids(a) === ids(b)
}

export function planQuote(
  plans: readonly SubscriptionPlan[],
  addOns: readonly PlanAddOn[],
  selection: PlanSelection,
  current?: PlanSelection,
): PlanQuote {
  const plan = plans.find((item) => item.id === selection.planId) ?? plans[0]
  const charged = plan ? planChargedAddOns(addOns, { ...selection, planId: plan.id }) : []
  const items = plan ? [{ id: plan.id, label: `${plan.name} plan`, price: plan.price }, ...charged] : []
  const lines = items.map((item) => ({ id: item.id, label: item.label, amount: item.price[selection.cycle] }))
  const total = round(lines.reduce((sum, line) => sum + line.amount, 0))
  const normalized = { ...selection, planId: plan?.id ?? "", addOnIds: charged.map((addOn) => addOn.id) }
  const perMonth = monthlyCost(plans, addOns, normalized)
  const annualSavings =
    selection.cycle === "annual"
      ? round(
          Math.max(
            0,
            items.reduce((sum, item) => sum + item.price.monthly * 12 - item.price.annual, 0),
          ),
        )
      : 0
  const currentPerMonth = current ? monthlyCost(plans, addOns, current) : undefined
  const change: PlanChange = !current
    ? "new"
    : planSame(plans, addOns, normalized, current)
      ? "none"
      : current.planId === normalized.planId ||
          currentPerMonth === undefined ||
          cents(perMonth) === cents(currentPerMonth)
        ? "switch"
        : perMonth > currentPerMonth
          ? "upgrade"
          : "downgrade"
  return { ...normalized, planName: plan?.name ?? "", lines, total, perMonth, annualSavings, currentPerMonth, change }
}

export function planMoney(amount: number, currency = "USD", locale = "en-US") {
  const whole = Number.isInteger(round(amount))
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(amount)
}
export function planMoneyParts(amount: number, currency = "USD", locale = "en-US") {
  const parts = new Intl.NumberFormat(locale, { style: "currency", currency }).formatToParts(1)
  const first = parts.findIndex((part) => part.type === "integer")
  const last = parts.findLastIndex((part) => part.type === "integer" || part.type === "fraction")
  return {
    prefix: parts
      .slice(0, first)
      .map((part) => part.value)
      .join(""),
    suffix: parts
      .slice(last + 1)
      .map((part) => part.value)
      .join(""),
    fractionDigits: Number.isInteger(round(amount)) ? 0 : 2,
  }
}
export const planCycleNoun = (cycle: BillingCycle) => (cycle === "annual" ? "year" : "month")
export const planChangeLabel: Record<PlanChange, string> = {
  new: "New plan",
  upgrade: "Upgrade",
  downgrade: "Downgrade",
  switch: "Change",
  none: "Current plan",
}
