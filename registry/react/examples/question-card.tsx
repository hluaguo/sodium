import { useState } from "react"
import { QuestionCard } from "@/components/ui/question-card"

export function Example(props: { allowOther?: boolean } = {}) {
  const [answer, setAnswer] = useState("")
  return (
    <div style={{ display: "grid", gap: "0.75rem", width: "min(100%, 28rem)", minWidth: 0 }}>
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
      {answer ? (
        <span style={{ color: "var(--sd-muted-fg)", fontSize: "var(--sd-text-xs)" }}>Sent to the agent: {answer}</span>
      ) : null}
    </div>
  )
}
