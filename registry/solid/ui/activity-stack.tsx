import { For } from "solid-js"
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "./collapsible"
import "./activity-stack.css"

export type Activity = { id: string; title: string; detail?: string; time: string }
export type ActivityStackProps = { items: Activity[]; label?: string; defaultOpen?: boolean }
export function ActivityStack(props: ActivityStackProps) {
  return <div data-slot="activity-stack">
    <Collapsible defaultOpen={props.defaultOpen} data-stacked={props.items.length > 1 ? "" : undefined}>
      <CollapsibleTrigger aria-label={props.label ?? "Recent activity"}>
        <span data-sd-stack-icon="" aria-hidden="true">↗</span>
        <span data-sd-stack-summary=""><strong>{props.items[0]?.title ?? "No recent activity"}</strong><small>{props.items.length} {props.items.length === 1 ? "event" : "events"}{props.items.length ? " · " + props.items[0].time : ""}</small></span>
      </CollapsibleTrigger>
      <CollapsiblePanel>
        <div data-sd-activity-list="">
        <For each={props.items}>{(item) =>
          <div data-sd-activity-row=""><span aria-hidden="true" data-sd-activity-dot="" /><span><strong>{item.title}</strong><small>{item.detail}</small></span><time>{item.time}</time></div>
        }</For>
        </div>
      </CollapsiblePanel>
    </Collapsible>
  </div>
}
