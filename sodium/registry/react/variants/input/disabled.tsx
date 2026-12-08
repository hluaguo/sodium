import { Input } from "@/components/ui/input"

function Example() {
  return (
    <div style={{ display: "grid", gap: "0.75rem", width: "min(100%, 18rem)" }}>
      <Input aria-label="Workspace URL" defaultValue="sodium.dev/acme" readOnly />
      <Input aria-label="Billing email" defaultValue="billing@acme.com" disabled />
    </div>
  )
}

export { Example }
