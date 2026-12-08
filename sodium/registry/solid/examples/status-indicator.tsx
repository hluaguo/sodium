import { StatusIndicator, type Status } from "@/components/ui/status-indicator"

export function Example(props: { status?: Status; dotOnly?: boolean } = {}) {
  return (
    <div style={{ width: "min(100%, 20rem)", "min-width": "0" }}>
      <div style={{ display: "flex", gap: "0.5rem", "justify-content": "center" }}>
        <StatusIndicator status={props.status ?? "running"} dotOnly={props.dotOnly} />
      </div>
    </div>
  )
}
