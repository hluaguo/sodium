"use client"
import { ExecutionInspector, type ExecutionRun } from "@/components/ui/execution-inspector"

const run: ExecutionRun = {
  id: "RUN-0315",
  title: "Parallel report analysis",
  context: "11.4K",
  lanes: [
    { id: "coordinator", label: "Coordinator", context: "3.8K", cost: "$0.02" },
    { id: "research", label: "Research agent", context: "4.6K", cost: "$0.03" },
    { id: "analysis", label: "Analysis agent", context: "3.0K", cost: "$0.02" },
  ],
  spans: [
    {
      value: "plan-branches",
      label: "Plan branches",
      lane: "coordinator",
      start: 200,
      duration: 500,
      detail: "Split the report into independent research and analysis tasks.",
      metadata: [["Tasks", "2"]],
    },
    {
      value: "fork-agents",
      label: "Fork",
      lane: "coordinator",
      kind: "fork",
      start: 700,
      duration: 500,
      detail: "Dispatch the research and analysis agents in parallel.",
      metadata: [["Branches", "Research, Analysis"]],
    },
    {
      value: "wait-agents",
      label: "Wait for agents",
      lane: "coordinator",
      kind: "wait",
      start: 1200,
      duration: 1900,
      detail: "The coordinator is blocked until both agent outputs arrive.",
      metadata: [["Waiting for", "Research, Analysis"]],
    },
    {
      value: "read-sources-lane",
      label: "Read source files",
      lane: "research",
      start: 1200,
      duration: 1000,
      detail: "Read three source documents and collect relevant project facts.",
      metadata: [
        ["Sources", "brief.md, notes.md, plan.md"],
        ["Tokens", "2.8K"],
      ],
    },
    {
      value: "research-summary",
      label: "Summarize sources",
      lane: "research",
      start: 2200,
      duration: 800,
      detail: "Return an independently sourced summary to the coordinator.",
      metadata: [["Tokens", "1.8K"]],
    },
    {
      value: "analyze-data-lane",
      label: "Analyze metrics",
      lane: "analysis",
      start: 1200,
      duration: 1450,
      detail: "Compare the latest metrics against the previous reporting period.",
      metadata: [["Tokens", "2.4K"]],
    },
    {
      value: "validate-findings",
      label: "Validate findings",
      lane: "analysis",
      start: 2650,
      duration: 450,
      detail: "Check each claim against the available data before returning.",
      metadata: [["Tokens", "0.6K"]],
    },
    {
      value: "join-outputs",
      label: "Join",
      lane: "coordinator",
      kind: "join",
      start: 3100,
      duration: 500,
      detail: "Combine the completed branch outputs into a shared context.",
      metadata: [["Branches", "2 returned"]],
    },
    {
      value: "assemble-report",
      label: "Assemble report",
      lane: "coordinator",
      start: 3600,
      duration: 800,
      detail: "Write the report using both agents' verified results.",
      metadata: [["Format", "Markdown"]],
    },
  ],
}

export function Example() {
  return <ExecutionInspector run={run} />
}
