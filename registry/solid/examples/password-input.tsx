import { PasswordInput, PasswordInputControl, PasswordInputToggle } from "@/components/ui/password-input"

function Example(props: { disabled?: boolean; placeholder?: string } = {}) {
  return (
    <div style={{ width: "min(100%, 18rem)", display: "grid", gap: "0.5rem" }}>
      <span style={{ "font-size": "var(--sd-text-sm)", color: "var(--sd-muted-fg)" }}>Password</span>
      <PasswordInput name="password" autoComplete="off" disabled={props.disabled} data-agent-secret="">
        <PasswordInputControl aria-label="Password" placeholder={props.placeholder ?? "Enter password"} />
        <PasswordInputToggle aria-label="Show password">
          <span data-sd-password-show="" aria-hidden="true">
            Show
          </span>
          <span data-sd-password-hide="" aria-hidden="true">
            Hide
          </span>
        </PasswordInputToggle>
      </PasswordInput>
      <span style={{ "font-size": "var(--sd-text-xs)", color: "var(--sd-muted-fg)" }}>
        Your password stays private.
      </span>
    </div>
  )
}

export { Example }
