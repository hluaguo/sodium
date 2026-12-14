import { createSignal } from "solid-js"
import { Globe } from "@/components/ui/globe"
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control"

const cities: Record<string, { latitude: number; longitude: number }> = {
  Lisbon: { latitude: 38.72, longitude: -9.14 },
  Tokyo: { latitude: 35.68, longitude: 139.69 },
  Lima: { latitude: -12.05, longitude: -77.04 },
}

export function Example(props: { marker?: boolean; grid?: boolean } = {}) {
  const [city, setCity] = createSignal("Lisbon")
  return (
    <div style={{ display: "grid", "justify-items": "center", width: "min(100%, 22rem)", gap: "1rem" }}>
      <Globe
        label={"Daylight over " + city()}
        latitude={cities[city()].latitude}
        longitude={cities[city()].longitude}
        grid={props.grid}
        marker={props.marker}
      />
      <SegmentedControl
        aria-label="Globe location"
        value={city()}
        onValueChange={(next) => {
          if (next) setCity(next)
        }}
      >
        <SegmentedControlItem value="Lisbon">Lisbon</SegmentedControlItem>
        <SegmentedControlItem value="Tokyo">Tokyo</SegmentedControlItem>
        <SegmentedControlItem value="Lima">Lima</SegmentedControlItem>
      </SegmentedControl>
    </div>
  )
}
