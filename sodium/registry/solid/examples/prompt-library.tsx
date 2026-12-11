import { createSignal } from "solid-js"
import { PromptLibrary, type PromptTemplate } from "@/components/ui/prompt-library"
import { Textarea } from "@/components/ui/textarea"

const templates: PromptTemplate[] = [
  {
    id: "summary",
    title: "Summarize a document",
    category: "Writing",
    text: "Summarize the attached document in five clear bullets. Separate decisions from open questions.",
  },
  {
    id: "review",
    title: "Review a change",
    category: "Engineering",
    text: "Review the proposed change. Flag correctness, edge cases and regressions. Suggest concise fixes with examples.",
  },
  {
    id: "plan",
    title: "Plan next steps",
    category: "Planning",
    text: "Turn the project notes into a prioritized checklist. Identify owners, deadlines and blockers.",
  },
  {
    id: "update",
    title: "Draft an update",
    category: "Writing",
    text: "Draft a brief project update for stakeholders. Lead with progress, risks and the next milestone.",
  },
]

export function Example() {
  const [prompts, setPrompts] = createSignal(templates)
  const [message, setMessage] = createSignal("")
  let nextId = 1

  return (
    <div style={{ display: "grid", width: "min(100%, 38rem)", "min-width": "0" }}>
      <PromptLibrary
        prompts={prompts()}
        onInsert={(prompt) => {
          setMessage((draft) => (draft ? draft + "\n\n" + prompt.text : prompt.text))
        }}
        onCreate={(draft) => {
          const id = "saved-" + nextId++
          setPrompts((prompts) => [...prompts, { id, ...draft }])
          return id
        }}
        onRemove={(id) => {
          setPrompts((prompts) => prompts.filter((prompt) => prompt.id !== id))
        }}
      >
        <label style={{ display: "grid", gap: "0.25rem", "font-size": "var(--sd-text-sm)", "font-weight": "500" }}>
          Draft message
          <Textarea
            aria-label="Draft message"
            placeholder="Insert a saved prompt"
            value={message()}
            onValueChange={(value) => setMessage(value)}
            rows={3}
            autosize={false}
          />
        </label>
      </PromptLibrary>
    </div>
  )
}
