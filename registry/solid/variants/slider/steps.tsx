import { Slider } from "@/components/ui/slider"

function Example() {
  return (
    <div style={{ display: "grid", gap: "2rem", width: "min(100%, 20rem)" }}>
      <Slider label="Replicas" min={1} max={10} step={1} defaultValue={3} showValue />
      <Slider
        label="Sample rate"
        min={0}
        max={1}
        step={0.05}
        defaultValue={0.25}
        showValue
        format={{ style: "percent" }}
      />
    </div>
  )
}

export { Example }
