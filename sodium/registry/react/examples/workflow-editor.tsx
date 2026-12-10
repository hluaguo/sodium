"use client"
import { WorkflowEditor, type Step } from "@/components/ui/workflow-editor"

const steps: Step[] = [
  { id: "step-1", name: "Receive request", kind: "input", instruction: "Accept the request and project reference." },
  { id: "step-2", name: "Retrieve context", kind: "retrieve", instruction: "Load related project notes." },
  { id: "step-3", name: "Prepare summary", kind: "transform", instruction: "Draft a concise weekly summary." },
  { id: "step-4", name: "Review draft", kind: "review", instruction: "Request human review." },
  { id: "step-5", name: "Return report", kind: "output", instruction: "Return the approved report." },
]

export function Example() {
  return <WorkflowEditor initialSteps={steps} title="Weekly report workflow" defaultStep="step-3" />
}
