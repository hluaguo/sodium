import { EffortSelector } from "@/components/ui/effort-selector"

export function Example(props: { disabled?: boolean } = {}) {
  return (
    <div style={{ width: "min(100%, 20rem)", minWidth: 0 }}>
      <div style={{ display: "grid", justifyItems: "center" }}>
        <EffortSelector disabled={props.disabled} />
      </div>
    </div>
  )
}
