import { For } from "solid-js"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectLabel,
  SelectTrigger,
} from "@/components/ui/select"

const regions = [
  { value: "us-east", label: "US East" },
  { value: "us-west", label: "US West" },
  { value: "eu-central", label: "EU Central" },
  { value: "ap-south", label: "Asia Pacific" },
]

function Example() {
  return (
    <div style={{ width: "14rem" }}>
      <Select items={regions} defaultValue="eu-central">
        <SelectLabel>Region</SelectLabel>
        <SelectTrigger />
        <SelectContent>
          <For each={regions}>{(region) => <SelectItem value={region.value}>{region.label}</SelectItem>}</For>
        </SelectContent>
      </Select>
    </div>
  )
}

export { Example }
