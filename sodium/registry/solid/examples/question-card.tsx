import { createSignal, Show } from "solid-js"
import { QuestionCard } from "@/components/ui/question-card"

export function Example(props: { allowOther?: boolean } = {}) {
  const [answer, setAnswer] = createSignal("")
  return (
    <div style={{ display: "grid", gap: "0.75rem", width: "min(100%, 28rem)", "min-width": "0" }}>
      <QuestionCard
        question="Which environments should get the fix first?"
        allowOther={props.allowOther ?? true}
        onAnswer={setAnswer}
        options={[
          { value: "staging", label: "Staging only", description: "Watch it for a day before production." },
          { value: "canary", label: "Canary, then everyone", description: "5% of production traffic for an hour." },
          { value: "all", label: "Everywhere at once" },
        ]}
      />
      <Show when={answer()}>
        <span style={{ color: "var(--sd-muted-fg)", "font-size": "var(--sd-text-xs)" }}>
          Sent to the agent: {answer()}
        </span>
      </Show>
    </div>
  )
}
