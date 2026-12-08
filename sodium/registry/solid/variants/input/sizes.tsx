import { Input } from "@/components/ui/input"

function Example() {
  return (
    <div style={{ display: "grid", gap: "0.75rem", width: "min(100%, 18rem)" }}>
      <Input size="sm" aria-label="Small" placeholder="Small" />
      <Input size="md" aria-label="Medium" placeholder="Medium" />
      <Input size="lg" aria-label="Large" placeholder="Large" />
    </div>
  )
}

export { Example }
