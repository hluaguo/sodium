import { Slider } from "@/components/ui/slider"

function Example() {
  return (
    <div style={{ display: "grid", gap: "2rem", width: "min(100%, 20rem)" }}>
      <Slider label="Volume" defaultValue={60} showValue />
      <Slider
        label="Price"
        thumbLabels={["Minimum price", "Maximum price"]}
        defaultValue={[20, 80]}
        step={5}
        showValue
      />
    </div>
  )
}

export { Example }
