"use client"
import { ExecutionInspector, type ExecutionRun } from "@/components/ui/execution-inspector"

const run: ExecutionRun = {
  id: "RUN-0248",
  title: "Weekly report run",
  context: "8.4K",
  reviewSpan: "review",
  defaultExpanded: ["retrieve"],
  spans: [
    {
      value: "plan",
      label: "Plan request",
      category: "model",
      status: "complete",
      input: "Summarize this week’s milestones, risks and next actions.",
      output: "1. Retrieve notes\n2. Review the draft\n3. Format the report",
      start: 0,
      duration: 240,
      detail: "Prepared a three-step outline for the weekly report.",
      metadata: [
        ["Tokens", "1.1K"],
        ["Outline", "milestones, risks, next actions"],
      ],
    },
    {
      value: "retrieve",
      label: "Retrieve context",
      category: "subagent",
      status: "complete",
      input: '{"project":"weekly-report","limit":8}',
      output: "8 documents retrieved · 5 cache hits",
      start: 240,
      duration: 720,
      children: [
        {
          value: "search",
          label: "Search index",
          category: "tool",
          status: "complete",
          input: '{"query":"weekly milestones brief.md"}',
          output: "brief.md, notes.md, plan.md and 5 more",
          start: 280,
          duration: 320,
          detail: "Matched the current project and its latest milestones.",
          metadata: [
            ["Tokens", "0.8K"],
            ["Query", "weekly milestones brief.md"],
          ],
        },
        {
          value: "read",
          label: "Read sources",
          category: "tool",
          status: "complete",
          input: "brief.md, notes.md, plan.md",
          output: "Search rollout complete. Index rebuild scheduled for Friday.",
          start: 640,
          duration: 280,
          detail: "Read the selected reference documents.",
          metadata: [
            ["Tokens", "3.8K"],
            ["Sources", "brief.md, notes.md, plan.md"],
          ],
        },
      ],
      detail: "Located 8 matching project notes and reference documents.",
      metadata: [
        ["Tokens", "4.6K"],
        ["Matches", "8 documents · 62% cache hit"],
      ],
    },
    {
      value: "review",
      label: "Review changes",
      category: "gate",
      status: "waiting",
      kind: "wait",
      input: "weekly-report.md  (+24 −4)\n@@ Milestones @@\n- Search rollout in progress\n+ Search rollout complete",
      output: "Draft checked against 8 sources. No unresolved references.",
      start: 960,
      duration: 320,
      detail: "The draft is ready. Review the proposed changes before continuing.",
      metadata: [
        ["Target", "weekly-report.md"],
        ["Diff", "+24 −4 lines"],
      ],
    },
    {
      value: "compose",
      label: "Compose response",
      category: "model",
      input: "Format weekly-report.md as a concise Markdown summary.",
      start: 1280,
      duration: 520,
      detail: "Compose and format the approved report.",
      metadata: [
        ["Tokens", "1.5K"],
        ["Format", "markdown summary"],
      ],
    },
  ],
}

export function Example() {
  return <ExecutionInspector run={run} />
}
