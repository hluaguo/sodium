import { Slider } from "@/components/ui/slider"

function Example() {
  return (
    <div style={{ width: "min(100%, 20rem)" }}>
      <Slider label="Storage" defaultValue={80} showValue disabled />
    </div>
  )
}

export { Example }
