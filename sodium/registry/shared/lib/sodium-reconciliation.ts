/** Data, matching and formatting shared by the React and Solid reconciliation desks. */

/** A cleared line from a bank or ledger feed. Positive amounts are money received. */
export type ReconTransaction = {
  id: string
  /** ISO date, `YYYY-MM-DD`. */
  date: string
  description: string
  amount: number
  /** Remittance text or a payer reference, used to suggest invoices. */
  reference?: string
}
/** An open receivable that a transaction can settle. */
export type ReconInvoice = {
  id: string
  number: string
  customer: string
  /** ISO date, `YYYY-MM-DD`. */
  issued: string
  amount: number
}
/** One confirmed pairing: a transaction settles one or more invoices. */
export type ReconMatch = {
  transactionId: string
  invoiceIds: readonly string[]
  /** Transaction amount minus the invoice total: negative is short, positive is over. */
  difference: number
}
export type ReconFilter = "open" | "matched"
export type ReconCandidate = { invoice: ReconInvoice; score: number; reasons: string[] }

export type ReconciliationDeskProps = {
  transactions: readonly ReconTransaction[]
  invoices: readonly ReconInvoice[]
  /** Controlled confirmed matches. Leave unset to keep them inside the block. */
  matches?: readonly ReconMatch[]
  defaultMatches?: readonly ReconMatch[]
  /** Largest absolute difference that can still be confirmed. Defaults to 0 (exact). */
  tolerance?: number
  currency?: string
  locale?: string
  label?: string
  /** Confirm a pairing. Return a Promise to show pending; reject to keep it unmatched. */
  onConfirm?: (match: ReconMatch) => unknown
  /** Undo a confirmed pairing. Return a Promise to show pending; reject to keep it. */
  onUndo?: (match: ReconMatch) => unknown
  /** Every change to the confirmed matches. */
  onMatchesChange?: (matches: ReconMatch[]) => void
}

const cents = (value: number) => Math.round(value * 100)
const words = (value: string) =>
  value
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length > 2)
const days = (a: string, b: string) => Math.round(Math.abs(Date.parse(a) - Date.parse(b)) / 86_400_000)

export function reconTotal(invoices: readonly ReconInvoice[], ids: readonly string[]) {
  return (
    cents(invoices.filter((invoice) => ids.includes(invoice.id)).reduce((sum, invoice) => sum + invoice.amount, 0)) /
    100
  )
}
export function reconDifference(
  transaction: ReconTransaction,
  invoices: readonly ReconInvoice[],
  ids: readonly string[],
) {
  return (cents(transaction.amount) - cents(reconTotal(invoices, ids))) / 100
}
export function reconWithin(difference: number, tolerance = 0) {
  return Math.abs(cents(difference)) <= cents(Math.max(0, tolerance))
}

/** Invoices not claimed by any confirmed match. */
export function reconOpenInvoices(invoices: readonly ReconInvoice[], matches: readonly ReconMatch[]) {
  const used = new Set(matches.flatMap((match) => match.invoiceIds))
  return invoices.filter((invoice) => !used.has(invoice.id))
}

/** Ranks open invoices for a transaction by amount, reference, payer and date. */
export function reconCandidates(
  transaction: ReconTransaction,
  invoices: readonly ReconInvoice[],
  tolerance = 0,
): ReconCandidate[] {
  const text = `${transaction.description} ${transaction.reference ?? ""}`.toLowerCase()
  const tokens = new Set(words(text))
  return invoices
    .map((invoice) => {
      const reasons: string[] = []
      let score = 0
      const difference = (cents(transaction.amount) - cents(invoice.amount)) / 100
      if (cents(difference) === 0) {
        score += 4
        reasons.push("Same amount")
      } else if (reconWithin(difference, tolerance)) {
        score += 3
        reasons.push("Amount within tolerance")
      }
      if (text.includes(invoice.number.toLowerCase())) {
        score += 4
        reasons.push(`Reference ${invoice.number}`)
      }
      if (words(invoice.customer).some((word) => tokens.has(word))) {
        score += 2
        reasons.push("Same payer")
      }
      const apart = days(transaction.date, invoice.issued)
      if (Number.isFinite(apart) && apart <= 45) score += apart <= 14 ? 1 : 0.5
      return { invoice, score, reasons }
    })
    .sort(
      (a, b) =>
        b.score - a.score ||
        Math.abs(a.invoice.amount - transaction.amount) - Math.abs(b.invoice.amount - transaction.amount),
    )
}

/** The invoice set the desk proposes first: one exact invoice, two that add up, or the referenced one. */
export function reconSuggest(
  transaction: ReconTransaction,
  candidates: readonly ReconCandidate[],
  tolerance = 0,
): string[] {
  const top = candidates.slice(0, 8)
  const single = top.find((item) => reconWithin(transaction.amount - item.invoice.amount, tolerance) && item.score >= 4)
  if (single) return [single.invoice.id]
  for (let i = 0; i < top.length; i++) {
    for (let j = i + 1; j < top.length; j++) {
      const a = top[i]!,
        b = top[j]!
      if (
        a.score >= 2 &&
        b.score >= 2 &&
        reconWithin(transaction.amount - a.invoice.amount - b.invoice.amount, tolerance)
      )
        return [a.invoice.id, b.invoice.id]
    }
  }
  const referenced = top.find((item) => item.reasons.some((reason) => reason.startsWith("Reference")))
  return referenced ? [referenced.invoice.id] : []
}

export function reconMoney(amount: number, currency = "USD", locale = "en-US") {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}
/** Currency symbol placement for an animated figure. */
export function reconMoneyParts(currency = "USD", locale = "en-US") {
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
  }
}
export function reconDate(date: string, locale = "en-US") {
  const value = new Date(`${date}T00:00:00Z`)
  return Number.isNaN(value.getTime())
    ? date
    : new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", timeZone: "UTC" }).format(value)
}
/** Plain-language difference: "Balanced", "$10.00 short", "$2.50 over". */
export function reconDifferenceLabel(difference: number, currency?: string, locale?: string) {
  if (cents(difference) === 0) return "Balanced"
  return `${reconMoney(Math.abs(difference), currency, locale)} ${difference < 0 ? "short" : "over"}`
}
export function reconState(difference: number, tolerance = 0, empty = false) {
  if (empty) return "empty"
  if (cents(difference) === 0) return "balanced"
  return reconWithin(difference, tolerance) ? "tolerance" : difference < 0 ? "short" : "over"
}
