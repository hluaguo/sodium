import { createSignal, For } from "solid-js"
import { PasswordInput, PasswordInputControl, PasswordInputToggle } from "./password-input"
import { passwordRequirements, passwordScore } from "@/lib/sodium-password-strength"
import "./password-strength.css"

export type PasswordStrengthProps = {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  label?: string
  placeholder?: string
  name?: string
  disabled?: boolean
}

export function PasswordStrength(props: PasswordStrengthProps) {
  const [local, setLocal] = createSignal(() => props.defaultValue ?? "")
  const value = () => props.value ?? local()
  const score = () => passwordScore(value())
  return (
    <div data-slot="password-strength" data-score={score()}>
      <PasswordInput
        name={props.name}
        autoComplete="new-password"
        data-agent-secret=""
        disabled={props.disabled}
        value={value()}
        onValueChange={(next) => {
          setLocal(next)
          props.onValueChange?.(next)
        }}
      >
        <PasswordInputControl
          aria-label={props.label ?? "New password"}
          placeholder={props.placeholder ?? "Enter password"}
        />
        <PasswordInputToggle aria-label="Show password">
          <span data-sd-password-show="" aria-hidden="true">
            Show
          </span>
          <span data-sd-password-hide="" aria-hidden="true">
            Hide
          </span>
        </PasswordInputToggle>
      </PasswordInput>
      <div data-slot="password-strength-meter" aria-hidden="true">
        <For each={[1, 2, 3, 4]}>
          {(n) => (
            <span data-filled={n <= score() ? "" : undefined}>
              <span />
            </span>
          )}
        </For>
      </div>
      <span data-slot="password-strength-score" role="status">
        {score()} / 4 · {["No criteria met", "Weak", "Fair", "Good", "Strong"][score()]}
      </span>
      <ul data-slot="password-strength-requirements" aria-label="Password requirements">
        <For each={passwordRequirements}>
          {(requirement) => (
            <li data-met={requirement.test(value()) ? "" : undefined}>
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <circle cx="8" cy="8" r="5" data-unmet="" />
                <path d="m3.5 8 3 3 6-6" data-check="" />
              </svg>
              <span>{requirement.label}</span>
              <span data-sd-sr-only="">: {requirement.test(value()) ? "Met" : "Not met"}</span>
            </li>
          )}
        </For>
      </ul>
    </div>
  )
}
