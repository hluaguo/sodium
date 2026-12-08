import { TokenInput, TokenInputEditor, TriggerMenu, type TokenInputValue } from "@/components/ui/token-input"

const draft: TokenInputValue = ["Summarize ", { type: "file", value: "brief.md", label: "brief.md" }, " for "]
const triggers = [
  {
    char: "@",
    type: "mention",
    items: [
      { value: "ada", label: "Ada Chen" },
      { value: "kai", label: "Kai Wong" },
      { value: "sam", label: "Sam Rivera" },
    ],
  },
]

function Example(props: { placeholder?: string; readOnly?: boolean } = {}) {
  return (
    <div style={{ width: "min(100%, 24rem)", display: "grid", gap: "0.5rem" }}>
      <TokenInput defaultValue={draft} readOnly={props.readOnly}>
        <TokenInputEditor aria-label="Prompt" placeholder={props.placeholder ?? "Write a prompt…"} />
        <TriggerMenu triggers={triggers} />
      </TokenInput>
      <span style={{ color: "var(--sd-muted-fg)", "font-size": "var(--sd-text-xs)" }}>
        Type @ to mention a teammate. Select a token and press Backspace to remove it.
      </span>
    </div>
  )
}

export { Example }
