import { createSignal } from "solid-js"
import { Slider } from "@/components/ui/slider"
import { TexturedProgress } from "@/components/ui/textured-progress"
import { Toggle } from "@/components/ui/toggle"

export function Example() {
  const [value, setValue] = createSignal(55)
  const [animated, setAnimated] = createSignal(true)
  return (
    <div style={{ display: "grid", gap: "1.5rem", width: "min(100%, 26rem)" }}>
      <div style={{ display: "grid", gap: "1rem" }}>
        <TexturedProgress label="Bands" preset="bands" value={value()} animated={animated()} />
        <TexturedProgress label="Grain" preset="grain" value={value()} animated={animated()} />
        <TexturedProgress label="Liquid" preset="liquid" value={value()} animated={animated()} />
      </div>
      <Slider
        label="Progress amount"
        value={value()}
        onValueChange={(next) => {
          if (typeof next === "number") setValue(next)
        }}
      />
      <div style={{ "justify-self": "center" }}>
        <Toggle variant="outline" pressed={animated()} onPressedChange={(next) => setAnimated(next)}>
          Animate progress heads
        </Toggle>
      </div>
    </div>
  )
}
