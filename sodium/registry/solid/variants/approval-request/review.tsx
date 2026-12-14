import { createSignal, Show } from "solid-js"
import { ApprovalBatch } from "@/components/ui/approval-request"
import { Button } from "@/components/ui/button"

const edits = [
  { id: "title", title: "Shorten the headline", detail: "Design review" },
  { id: "body", title: "Clarify the next step", detail: "Invite a teammate to leave feedback." },
  { id: "action", title: "Rename the action", detail: "Copy review link" },
]

export function Example() {
  const [chosen, setChosen] = createSignal<string[]>()
  const text = (index: number, original: string) =>
    chosen()?.includes(edits[index].id) ? edits[index].detail : original
  return (
    <div style={{ display: "grid", gap: "1.5rem", width: "min(100%,28rem)", "min-width": 0 }}>
      <div style={{ display: "grid", gap: "0.5rem" }}>
        <strong style={{ font: "600 1.5rem/1.25 var(--sd-font)", "letter-spacing": "-0.04em" }}>
          {text(0, "Share your work for review")}
        </strong>
        <span style={{ color: "var(--sd-muted-fg)" }}>{text(1, "Send a link so someone can take a look.")}</span>
        <span style={{ font: "500 var(--sd-text-sm)/1.5 var(--sd-font)" }}>{text(2, "Share link")}</span>
      </div>
      <Show
        when={chosen()}
        fallback={
          <ApprovalBatch title="Review copy edits" items={edits} onApprove={setChosen} onDeny={() => setChosen([])} />
        }
      >
        <div style={{ display: "flex", "align-items": "center", "justify-content": "space-between", gap: "0.75rem" }}>
          <span role="status">
            {chosen()?.length
              ? chosen()?.length === 1
                ? "1 edit accepted"
                : chosen()?.length + " edits accepted"
              : "Original copy kept"}
          </span>
          <Button size="sm" variant="outline" onClick={() => setChosen(undefined)}>
            Review again
          </Button>
        </div>
      </Show>
    </div>
  )
}
