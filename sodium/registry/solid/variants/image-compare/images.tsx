import { createSignal } from "solid-js"
import { ImageCompare } from "@/components/ui/image-compare"

function image(shaded: boolean) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 220">
    <rect width="360" height="220" fill="#ededed"/>
    <circle cx="180" cy="110" r="72" fill="${shaded ? "#777" : "#ccc"}" stroke="#252525" stroke-width="1.5"/>
    <path d="M108 110 180 38 252 110 180 182Z" fill="${shaded ? "#eee" : "none"}" stroke="#252525" stroke-width="1.5"/>
    <path d="M180 38v144M108 110h144" stroke="#252525" stroke-width="1.5"/>
  </svg>`
  return "data:image/svg+xml," + encodeURIComponent(svg)
}

export function Example() {
  const [value, setValue] = createSignal(50)
  return (
    <ImageCompare
      title="Surface treatment"
      value={value()}
      onValueChange={setValue}
      before={{ src: image(false), alt: "Geometric plate with pale shading" }}
      after={{ src: image(true), alt: "Geometric plate with dark shading" }}
      beforeLabel="Clay"
      afterLabel="Rendered"
      label="Surface comparison position"
      presets={false}
    />
  )
}
