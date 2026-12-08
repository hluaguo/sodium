import { createSignal } from "solid-js"
import { InlineEditableText } from "@/components/ui/inline-editable-text"

export function Example(props: { disabled?: boolean; placeholder?: string } = {}) {
  const [saved, setSaved] = createSignal("")
  return (
    <div style={{ width: "min(100%, 20rem)", "min-width": "0" }}>
      <div data-sd-inline-example="">
        <InlineEditableText
          label="Project title"
          defaultValue="Untitled project"
          disabled={props.disabled}
          placeholder={props.placeholder ?? "Add a title"}
          onCommit={(value) => setSaved("Saved: " + value)}
        />
        <span data-sd-inline-hint="">Enter to save · Esc to cancel</span>
        <span data-sd-inline-announcement="" aria-live="polite">
          {saved()}
        </span>
      </div>
    </div>
  )
}
