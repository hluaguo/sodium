/** Shared directory data shape and search behavior. */
export type CustomerActivity = { id: string; title: string; date: string; detail?: string }
export type Customer = {
  id: string
  name: string
  contact: string
  email: string
  status: "active" | "trial" | "at-risk"
  annualValue: number
  since: string
  owner: string
  followUp: boolean
  activity: readonly CustomerActivity[]
}
export type CustomerDirectoryProps = {
  customers: readonly Customer[]
  currency?: string
  defaultSelectedId?: string
  onSelect?: (id: string) => void
  onFollowUpChange?: (id: string, required: boolean) => void
}
export const customerStatusLabels = { active: "Active", trial: "Trial", "at-risk": "At risk" } as const
export function customerSearch(customers: readonly Customer[], query: string, followUpOnly: boolean) {
  const q = query.trim().toLowerCase()
  return customers.filter(
    (customer) =>
      (!followUpOnly || customer.followUp) &&
      (!q ||
        [customer.name, customer.contact, customer.email, customer.owner].some((part) =>
          part.toLowerCase().includes(q),
        )),
  )
}
export function customerInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .filter((word) => /[\p{L}\p{N}]/u.test(word))
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("")
}
export function customerMoney(amount: number, currency = "USD") {
  return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount)
}
