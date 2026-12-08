import { ResearchWorkbench, type ResearchFinding, type ResearchSource } from "@/components/ui/research-workbench"

const sources: ResearchSource[] = [
  {
    id: "funnel",
    title: "Onboarding funnel, Q3",
    url: "https://data.example.com/funnel-q3",
    excerpt: "Import step completion: 58% of new workspaces.",
  },
  { id: "tickets", title: "Support tickets tagged “setup”", url: "https://support.example.com/tags/setup" },
  {
    id: "interviews",
    title: "Customer interviews, round 4",
    excerpt: "I gave up when the import asked for an API key.",
  },
  { id: "pricing", title: "Pricing page experiment", url: "https://notes.example.com/pricing-test" },
  { id: "forum", title: "Community threads on sync", status: "reading" },
]

const findings: ResearchFinding[] = [
  {
    id: "import",
    text: "Workspaces that skip the data import churn at twice the rate of those that finish it.",
    sources: ["funnel", "interviews"],
  },
  {
    id: "keys",
    text: "Most first-week setup tickets are about API keys, not pricing.",
    sources: ["tickets", "interviews"],
  },
  { id: "price", text: "The pricing test showed no effect on churn in the first 30 days.", sources: ["pricing"] },
  { id: "invite", text: "Teams that invite a second member in week one rarely churn.", sources: ["funnel"] },
  { id: "sync", text: "Slow sync comes up as a reason to leave.", sources: ["forum"] },
]

export function Example() {
  return (
    <div style={{ width: "min(100%, 52rem)", "min-width": "0" }}>
      <ResearchWorkbench
        question="Why do new workspaces churn in their first 30 days?"
        sources={sources}
        findings={findings}
        defaultValue={{ excluded: [], verdicts: { import: "kept" } }}
      />
    </div>
  )
}
