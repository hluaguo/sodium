import { JsonViewer } from "@/components/ui/json-viewer"

const result = {
  tool: "search_orders",
  status: "ok",
  durationMs: 184,
  cached: false,
  cursor: null,
  query: { customer: "Northwind", since: "2026-11-01", limit: 3 },
  orders: [
    { id: "ord_1042", total: 129.5, currency: "EUR", items: 3, shipped: true },
    { id: "ord_1043", total: 48, currency: "EUR", items: 1, shipped: false },
  ],
  theme: { accent: "#181818", surface: "oklch(0.96 0 0)" },
  note: "Two open orders match. The second is waiting on a payment confirmation from the customer's bank before it can be packed and shipped.",
}

function Example(props: { toolbar?: boolean; expandDepth?: number } = {}) {
  return (
    <div style={{ width: "min(100%, 28rem)", "min-width": "0" }}>
      <JsonViewer data={result} label="Tool result" toolbar={props.toolbar} expandDepth={props.expandDepth} />
    </div>
  )
}

export { Example }
