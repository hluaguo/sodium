import { Meter, MeterIndicator, MeterLabel, MeterTrack, MeterValue } from "@/components/ui/meter"

function Example(props: { value?: number; label?: string } = {}) {
  return (
    <div style={{ width: "min(100%, 19rem)" }}>
      <Meter value={props.value ?? 68} max={100}>
        <MeterLabel>{props.label ?? "Context budget"}</MeterLabel>
        <MeterValue />
        <MeterTrack>
          <MeterIndicator />
        </MeterTrack>
      </Meter>
    </div>
  )
}

export { Example }
