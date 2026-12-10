"use client"
import { AgentComposer } from "@/components/ui/agent-composer"

const models = [
  { value: "swift", label: "Swift", description: "Quick drafts and routine tasks", mark: "S" },
  { value: "atlas", label: "Atlas", description: "Balanced analysis", mark: "A" },
  { value: "deep", label: "Deep", description: "Thorough reasoning", mark: "D" },
]

const mentions = [
  { value: "brief.md", label: "brief.md" },
  { value: "notes.md", label: "notes.md" },
  { value: "plan.md", label: "plan.md" },
]

const promptStarters = [
  { label: "Summarize milestones", text: "Summarize the latest milestones from ", file: "brief.md" },
  { label: "List delivery risks", text: "List outstanding risks and blockers from ", file: "notes.md" },
  { label: "Draft release checklist", text: "Turn the steps into a release checklist from ", file: "plan.md" },
]

function sampleReply(signal: AbortSignal): Promise<string> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new Error("Run stopped"))
      return
    }
    const stop = () => {
      clearTimeout(timer)
      reject(new Error("Run stopped"))
    }
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", stop)
      resolve(
        "Draft prepared. Review the project milestones, outstanding risks, and next three actions before publishing.",
      )
    }, 1400)
    signal.addEventListener("abort", stop, { once: true })
  })
}

export function Example() {
  return (
    <AgentComposer
      models={models}
      defaultModel="atlas"
      mentions={mentions}
      promptStarters={promptStarters}
      initialPrompt={[promptStarters[0].text, { type: "file", value: "brief.md", label: "brief.md" }]}
      onSend={(_, signal) => sampleReply(signal)}
    />
  )
}
