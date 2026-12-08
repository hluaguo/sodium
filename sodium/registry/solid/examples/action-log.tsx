import { createSignal } from "solid-js"
import { ActionLog, type LoggedAction } from "@/components/ui/action-log"

const initial: LoggedAction[] = [
  { id: "pr", title: "Opened pull request #482", detail: "fix: renew sessions before expiry", time: "14:32" },
  { id: "push", title: "Pushed 3 commits", detail: "fix/session-expiry", time: "14:31" },
  { id: "email", title: "Emailed the on-call channel", time: "14:20", reversible: false },
  { id: "label", title: "Labeled issue #4821 as bug", time: "14:02" },
]

export function Example() {
  const [items, setItems] = createSignal(initial)
  return (
    <div style={{ width: "min(100%, 30rem)", "min-width": "0" }}>
      <ActionLog
        label="Agent actions"
        items={items()}
        onUndo={(id) => setItems((list) => list.map((item) => (item.id === id ? { ...item, undone: true } : item)))}
      />
    </div>
  )
}
