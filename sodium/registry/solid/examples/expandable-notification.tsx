import { createSignal } from "solid-js"
import { ExpandableNotification, type NotificationTone } from "@/components/ui/expandable-notification"
import { Button } from "@/components/ui/button"

export function Example(props: { tone?: NotificationTone } = {}) {
  const [dismissed, setDismissed] = createSignal(false)
  return (
    <div style={{ width: "min(100%, 20rem)", "min-width": "0" }}>
      {dismissed() ? (
        <Button variant="outline" onClick={() => setDismissed(false)}>
          Restore notification
        </Button>
      ) : (
        <ExpandableNotification
          title="Report ready"
          summary="Your weekly summary is available."
          detail="The report includes activity, completed tasks, and usage for the last seven days."
          time="Just now"
          tone={props.tone ?? "success"}
          onDismiss={() => setDismissed(true)}
        />
      )}
    </div>
  )
}
