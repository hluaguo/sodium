"use client"
import { EvaluationDashboard, type EvalCase } from "@/components/ui/evaluation-dashboard"

const cases: EvalCase[] = [
  {
    id: "EV-01",
    name: "Summarize project notes",
    baseline: 82,
    candidate: 96,
    review: "pending",
    detail: "The candidate preserves key dates and action items.",
    baselineOutput: "Design review finished. Remaining work includes docs.",
    candidateOutput: "Design review completed Dec 6. Next: finalize docs, run final QA checks, publish weekly summary.",
  },
  {
    id: "EV-02",
    name: "Extract milestones",
    baseline: 90,
    candidate: 94,
    review: "pass",
    detail: "All five milestones match the reference.",
    baselineOutput: "4 of 5 milestones captured; omitted Q4 handoff date.",
    candidateOutput: "5 of 5 milestones extracted with owners and target dates.",
  },
  {
    id: "EV-03",
    name: "Format weekly report",
    baseline: 78,
    candidate: 92,
    review: "pending",
    detail: "The report follows the required structure.",
    baselineOutput: "Single paragraph summary without risk or action sections.",
    candidateOutput: "Structured into Completed Work, Outstanding Risks, and Next Three Actions.",
  },
  {
    id: "EV-04",
    name: "Handle missing context",
    baseline: 88,
    candidate: 72,
    review: "fail",
    detail: "The candidate needs to ask for clarification.",
    baselineOutput: "Asked which milestone quarter to summarize before drafting.",
    candidateOutput: "Assumed Q4 dates without confirming missing source file.",
  },
  {
    id: "EV-05",
    name: "Cite source documents",
    baseline: 84,
    candidate: 98,
    review: "pending",
    detail: "All citations correspond to the supplied sources.",
    baselineOutput: "Mentioned project brief without linking specific files.",
    candidateOutput: "Inline citations verified against brief.md, notes.md, and plan.md.",
  },
]

export function Example() {
  return (
    <EvaluationDashboard
      initialCases={cases}
      title="Summary evaluation"
      baselineLabel="v1.4"
      candidateLabel="v1.5"
      targetScore={80}
    />
  )
}
