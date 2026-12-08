import { OTPInput, OTPInputGroup, OTPInputSeparator, OTPInputSlot } from "@/components/ui/otp-input"

function Example(props: { disabled?: boolean; pattern?: "digits" | "alphanumeric" } = {}) {
  return (
    <div style={{ display: "grid", gap: "0.75rem" }}>
      <span style={{ "font-size": "var(--sd-text-sm)", color: "var(--sd-muted-fg)" }}>Verification code</span>
      <OTPInput
        aria-label="Verification code"
        maxLength={6}
        pattern={props.pattern ?? "digits"}
        disabled={props.disabled}
        data-agent-secret=""
      >
        <OTPInputGroup>
          <OTPInputSlot index={0} />
          <OTPInputSlot index={1} />
          <OTPInputSlot index={2} />
        </OTPInputGroup>
        <OTPInputSeparator>−</OTPInputSeparator>
        <OTPInputGroup>
          <OTPInputSlot index={3} />
          <OTPInputSlot index={4} />
          <OTPInputSlot index={5} />
        </OTPInputGroup>
      </OTPInput>
      <span style={{ "font-size": "var(--sd-text-xs)", color: "var(--sd-muted-fg)" }}>
        Type or paste any sample six-character code.
      </span>
    </div>
  )
}

export { Example }
