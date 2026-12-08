import { Slider } from "@/components/ui/slider"

function Example() {
  return (
    <div style={{ display: "flex", gap: "2.5rem", height: "10rem" }}>
      <Slider label="Bass" orientation="vertical" defaultValue={40} />
      <Slider label="Mid" orientation="vertical" defaultValue={65} />
      <Slider label="Treble" orientation="vertical" defaultValue={50} />
    </div>
  )
}

export { Example }
