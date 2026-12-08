import { createSignal } from "solid-js"
import { InlineConfirm } from "@/components/ui/inline-confirm"
import { Button } from "@/components/ui/button"

export function Example() {
  const [revoked, setRevoked] = createSignal(false)
  return (
    <div style={{ width: "min(100%, 24rem)", display: "grid", gap: "0.75rem", "justify-items": "start" }}>
      <span style={{ "font-weight": "500" }}>API token</span>
      <span role="status" style={{ color: "var(--sd-muted-fg)", "font-size": "var(--sd-text-sm)" }}>
        {revoked() ? "Token revoked" : "Token active"}
      </span>
      <InlineConfirm
        label="Revoke API token"
        danger
        disabled={revoked()}
        onConfirm={() => {
          setRevoked(true)
        }}
      />
      <Button size="sm" variant="ghost" disabled={!revoked()} onClick={() => setRevoked(false)}>
        Reset
      </Button>
    </div>
  )
}
