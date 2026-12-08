/** Data and calculations shared by the React and Solid pipeline blocks. */
export const dealStages = [
  { id: "qualified", label: "Qualified", next: "proposal" },
  { id: "proposal", label: "Proposal", next: "won" },
  { id: "won", label: "Won", next: "qualified" },
] as const
export type DealStage = (typeof dealStages)[number]["id"]
export type Deal = {
  id: string
  name: string
  company: string
  owner: string
  value: number
  stage: DealStage
  due: string
}
export type DealPipelineProps = {
  deals: readonly Deal[]
  /** When present, the toolbar can narrow the board to this owner. */
  currentOwner?: string
  currency?: string
  onMove?: (id: string, stage: DealStage) => void
}
export function dealSearch(deals: readonly Deal[], query: string, owner?: string) {
  const q = query.trim().toLowerCase()
  return deals.filter(
    (deal) =>
      (!owner || deal.owner === owner) &&
      (!q || [deal.name, deal.company, deal.owner].some((value) => value.toLowerCase().includes(q))),
  )
}
export function dealTotal(deals: readonly Deal[], stage?: DealStage) {
  return deals.filter((deal) => !stage || deal.stage === stage).reduce((sum, deal) => sum + deal.value, 0)
}
export function dealMoney(amount: number, currency = "USD") {
  return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount)
}
export function dealInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .filter((word) => /[\p{L}\p{N}]/u.test(word))
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("")
}
