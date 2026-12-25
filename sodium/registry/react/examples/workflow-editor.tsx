"use client"
import { WorkflowEditor, type RunStep, type Step } from "@/components/ui/workflow-editor"

const steps: Step[] = [
  { id: "request", name: "Receive request", kind: "input", instruction: "Read the message and the order number." },
  { id: "order", name: "Look up order", kind: "retrieve", instruction: "Find the order and check the refund rules." },
  {
    id: "draft",
    name: "Draft reply",
    kind: "transform",
    instruction: "Write a short reply that says what happens next.",
  },
  { id: "check", name: "Check with support", kind: "review", instruction: "Ask a person to read the reply first." },
  { id: "send", name: "Send reply", kind: "output", instruction: "Email the approved reply and start the refund." },
]

const outputs: Record<string, string[]> = {
  request: ["Order 4182. “The lamp arrived with a cracked base.”"],
  order: ["Desk lamp, £48, delivered 3 days ago. Refunds are open for 30 days."],
  draft: [
    "“Your refund of £48 has been approved and will be processed within 5 days.”",
    "“Sorry the lamp arrived broken. Your £48 is on its way back and should reach you within 5 days. You don’t need to return the lamp.”",
  ],
  send: ["The reply is ready for order 4182. This was a preview, so nothing was sent."],
}

const runStep: RunStep = async (step, { revision }) => {
  await new Promise((resolve) => setTimeout(resolve, 900))
  const results = outputs[step.id]
  return results?.[Math.min(revision, results.length - 1)] ?? `Checked: ${step.instruction}`
}

export function Example() {
  return <WorkflowEditor title="Refund requests" initialSteps={steps} defaultStep="draft" runStep={runStep} />
}
