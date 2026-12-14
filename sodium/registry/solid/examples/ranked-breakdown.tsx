import { RankedBreakdown } from "@/components/ui/ranked-breakdown"

const channels = [
  {
    id: "search",
    label: "Search",
    value: 8420,
    previous: 7810,
    history: [602, 540, 724, 682, 712, 850, 716, 842, 894, 804, 943, 952],
  },
  {
    id: "direct",
    label: "Direct",
    value: 5921,
    previous: 6205,
    history: [540, 590, 496, 563, 604, 582, 525, 566, 481, 492, 518, 477],
  },
  {
    id: "newsletter",
    label: "Newsletter",
    value: 3758,
    previous: 2540,
    history: [240, 354, 269, 272, 250, 540, 302, 289, 352, 401, 378, 558],
  },
  {
    id: "referral",
    label: "Referrals",
    value: 1830,
    previous: 1685,
    history: [165, 132, 175, 142, 154, 162, 186, 142, 158, 191, 187, 182],
  },
  {
    id: "social",
    label: "Social",
    value: 1338,
    previous: 1204,
    history: [98, 142, 105, 92, 116, 137, 124, 142, 150, 129, 152, 149],
  },
  {
    id: "community",
    label: "Community",
    value: 640,
    previous: 560,
    history: [39, 47, 28, 63, 59, 55, 42, 47, 63, 73, 80, 72],
  },
  {
    id: "partners",
    label: "Partners",
    value: 384,
    previous: 394,
    history: [32, 37, 34, 30, 35, 37, 28, 38, 29, 32, 31, 29],
  },
  { id: "other", label: "Other", value: 217, previous: 174, history: [17, 14, 16, 20, 18, 14, 24, 19, 20, 23, 21, 25] },
]

export function Example() {
  return (
    <div style={{ width: "min(100%, 34rem)", "min-width": "0" }}>
      <RankedBreakdown title="Sources" items={channels} pageSize={5} />
    </div>
  )
}
