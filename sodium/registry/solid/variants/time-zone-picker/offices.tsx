import { TimeZonePicker } from "@/components/ui/time-zone-picker"

const offices = [
  { value: "America/Vancouver", label: "Pacific studio", keywords: ["Vancouver", "Canada"] },
  { value: "Europe/Lisbon", label: "Atlantic studio", keywords: ["Lisbon", "Portugal"] },
  { value: "Asia/Singapore", label: "Asia studio", keywords: ["Singapore"] },
]

export function Example() {
  return (
    <div style={{ width: "min(100%, 18rem)" }}>
      <TimeZonePicker zones={offices} name="office" label="Office" placeholder="Find an office" />
    </div>
  )
}
