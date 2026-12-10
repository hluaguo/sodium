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
      start: 240,
      duration: 720,
      children: [
        {
          value: "search",
          label: "Search index",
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
