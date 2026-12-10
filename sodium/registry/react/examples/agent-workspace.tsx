"use client"
import { AgentWorkspace } from "@/components/ui/agent-workspace"

const files = [
  {
    value: "project",
    label: "project",
    children: [
      { value: "brief.md", label: "brief.md" },
      { value: "notes.md", label: "notes.md" },
      { value: "plan.md", label: "plan.md" },
    ],
  },
  { value: "report.md", label: "report.md" },
]

const fileText: Record<string, string> = {
  "brief.md":
    "Project brief\n\nPrepare a concise weekly summary covering completed work, outstanding risks, and the next three actions.",
  "notes.md": "Meeting notes\n\nDesign review complete. Documentation and final checks remain.",
  "plan.md": "Release plan\n\n1. Review draft\n2. Confirm changes\n3. Publish report",
  "report.md": "Weekly report\n\nDraft pending review.",
}

export function Example() {
  return (
    <AgentWorkspace
      files={files}
      fileText={fileText}
      defaultFile="brief.md"
      defaultExpanded={["project"]}
      initialDraft="Summarize the brief."
      initialMessages={[
        {
          id: 1,
          request: "What is the goal?",
          file: "brief.md",
          reply: "Prepare a concise weekly summary with the next three actions.",
        },
      ]}
      onSend={(_, file) => `Context attached: ${file}. Draft prepared for review.`}
    />
  )
}
