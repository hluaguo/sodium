import { ActivityStack, type Activity } from "@/components/ui/activity-stack"
const events: Activity[] = [
  { id: "1", title: "Review completed", detail: "Three files checked", time: "Now" },
  { id: "2", title: "Draft generated", detail: "Changes ready to inspect", time: "2m ago" },
  { id: "3", title: "Context retrieved", detail: "8 sources loaded", time: "5m ago" },
]

export function Example(props: { count?: number } = {}) {
  return <div style={{ width: "min(100%, 20rem)", "min-width": "0" }}>
    <ActivityStack items={events.slice(0, props.count ?? 3)} />
  </div>
}
