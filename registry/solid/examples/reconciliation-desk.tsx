import { createSignal } from "solid-js"
import {
  ReconciliationDesk,
  type ReconInvoice,
  type ReconMatch,
  type ReconTransaction,
} from "@/components/ui/reconciliation-desk"

const transactions: ReconTransaction[] = [
  { id: "t1", date: "2026-12-01", description: "Northline Studio payment", amount: 1240, reference: "INV-1042" },
  { id: "t2", date: "2026-12-02", description: "Atlas Works transfer", amount: 3180, reference: "INV-1044 INV-1045" },
  { id: "t3", date: "2026-12-03", description: "Form & Field card payout", amount: 857.5, reference: "Payout 2219" },
  { id: "t4", date: "2026-12-04", description: "Stillwater ACH", amount: 4200, reference: "Q4 retainer" },
  { id: "t5", date: "2026-12-05", description: "Common Ground deposit", amount: 615 },
]

const invoices: ReconInvoice[] = [
  { id: "i1", number: "INV-1042", customer: "Northline Studio", issued: "2026-11-18", amount: 1240 },
  { id: "i2", number: "INV-1043", customer: "Northline Studio", issued: "2026-11-25", amount: 980 },
  { id: "i3", number: "INV-1044", customer: "Atlas Works", issued: "2026-11-10", amount: 1980 },
  { id: "i4", number: "INV-1045", customer: "Atlas Works", issued: "2026-11-20", amount: 1200 },
  { id: "i5", number: "INV-1046", customer: "Form & Field", issued: "2026-11-21", amount: 860 },
  { id: "i6", number: "INV-1047", customer: "Stillwater", issued: "2026-11-28", amount: 4200 },
  { id: "i7", number: "INV-1048", customer: "Common Ground", issued: "2026-11-30", amount: 600 },
  { id: "i8", number: "INV-1049", customer: "Common Ground", issued: "2026-12-01", amount: 640 },
]

const initialMatches: ReconMatch[] = [{ transactionId: "t4", invoiceIds: ["i6"], difference: 0 }]

export function Example() {
  const [matches, setMatches] = createSignal(initialMatches)
  return (
    <ReconciliationDesk
      transactions={transactions}
      invoices={invoices}
      matches={matches()}
      tolerance={5}
      onConfirm={(match) => setMatches((items) => [...items, match])}
      onUndo={(match) => setMatches((items) => items.filter((item) => item.transactionId !== match.transactionId))}
    />
  )
}
