"use client"
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "./collapsible"
import { Button } from "./button"
import "./expandable-notification.css"

export type NotificationTone = "neutral" | "success" | "warning" | "error"
export type ExpandableNotificationProps = {
  title: string
  summary: string
  detail: string
  time?: string
  tone?: NotificationTone
  defaultOpen?: boolean
  onDismiss?: () => void
}
export function ExpandableNotification(props: ExpandableNotificationProps) {
  return (
    <div data-slot="expandable-notification" data-tone={props.tone ?? "neutral"}>
      <Collapsible defaultOpen={props.defaultOpen}>
        <CollapsibleTrigger aria-label={props.title}>
          <span data-sd-notification-icon="" aria-hidden="true">
            {props.tone === "success" ? "✓" : props.tone === "warning" || props.tone === "error" ? "!" : "i"}
          </span>
          <span data-sd-notification-summary="">
            <strong>{props.title}</strong>
            <small>{props.summary}</small>
          </span>
        </CollapsibleTrigger>
        <CollapsiblePanel>
          <div data-sd-notification-detail="">{props.detail}</div>
          {props.onDismiss ? (
            <Button variant="outline" size="sm" aria-label="Dismiss notification" onClick={() => props.onDismiss?.()}>
              Dismiss
            </Button>
          ) : null}
        </CollapsiblePanel>
      </Collapsible>
      {props.time ? <span data-sd-notification-time="">{props.time}</span> : null}
    </div>
  )
}
