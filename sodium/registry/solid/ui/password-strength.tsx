import { createSignal, For } from "solid-js"
import { Meter, MeterIndicator, MeterTrack } from "./meter"
import { StatusGlyph } from "./status-glyph"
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
      <Meter
        value={score()}
        max={passwordRequirements.length}
        aria-label="Password criteria met"
        aria-valuetext={`${score()} of ${passwordRequirements.length} requirements met`}
      >
        <MeterTrack>
          <MeterIndicator />
        </MeterTrack>
      </Meter>
      <span data-slot="password-strength-score" role="status">
        {score()} / {passwordRequirements.length} · {["No criteria met", "Weak", "Fair", "Good", "Strong"][score()]}
      </span>
      <ul data-slot="password-strength-requirements" aria-label="Password requirements">
        <For each={passwordRequirements}>
          {(requirement) => (
            <li data-met={requirement.test(value()) ? "" : undefined}>
              <StatusGlyph status={requirement.test(value()) ? "complete" : "pending"} />
              <span>{requirement.label}</span>
              <span data-sd-sr-only="">: {requirement.test(value()) ? "Met" : "Not met"}</span>
            </li>
          )}
        </For>
      </ul>
    </div>
  )
}
