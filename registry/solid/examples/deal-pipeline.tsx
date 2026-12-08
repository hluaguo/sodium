import { createSignal } from "solid-js"
import { DealPipeline, type Deal } from "@/components/ui/deal-pipeline"

const initialDeals: Deal[] = [
  {
    id: "d1",
    name: "Studio rollout",
    company: "Form & Field",
    owner: "Sam Lee",
    value: 12400,
    stage: "qualified",
    due: "Dec 12",
  },
  {
    id: "d2",
    name: "Annual plan",
    company: "Northline",
    owner: "Mina Park",
    value: 18600,
    stage: "qualified",
    due: "Dec 18",
  },
  {
    id: "d3",
    name: "Platform upgrade",
    company: "Atlas Works",
    owner: "Sam Lee",
    value: 32000,
    stage: "proposal",
    due: "Dec 9",
  },
  {
    id: "d4",
    name: "Team expansion",
    company: "Common Ground",
    owner: "Alex Chen",
    value: 8400,
    stage: "proposal",
    due: "Dec 20",
  },
  {
    id: "d5",
    name: "Workspace renewal",
    company: "Stillwater",
    owner: "Mina Park",
    value: 24600,
    stage: "won",
    due: "Dec 2",
  },
]

export function Example() {
  const [deals, setDeals] = createSignal(initialDeals)
  return (
    <DealPipeline
      deals={deals()}
      currentOwner="Sam Lee"
      onMove={(id, stage) => setDeals((items) => items.map((deal) => (deal.id === id ? { ...deal, stage } : deal)))}
    />
  )
}
