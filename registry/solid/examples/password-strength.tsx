import { PasswordStrength } from "@/components/ui/password-strength"

export function Example() {
  return (
    <div style={{ display: "grid", gap: "0.5rem", width: "min(100%, 18rem)" }}>
      <span style={{ "font-size": "var(--sd-text-sm)", color: "var(--sd-muted-fg)" }}>New passphrase</span>
      <PasswordStrength label="New passphrase" />
    </div>
  )
}
