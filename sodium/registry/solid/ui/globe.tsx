import { createEffect, onSettled } from "solid-js"
import { mountGlobe, type GlobeProps } from "@/lib/sodium-globe"
import "./globe.css"

export type { GlobeProps, GlobePoint } from "@/lib/sodium-globe"
export { isDaylight } from "@/lib/sodium-globe"

export function Globe(props: GlobeProps) {
  let canvas!: HTMLCanvasElement
  let view: ReturnType<typeof mountGlobe>
  const options = () => ({
    latitude: props.latitude,
    longitude: props.longitude,
    at: props.at,
    grid: props.grid,
    duration: props.duration,
  })
  onSettled(() => {
    view = mountGlobe(canvas, options())
    return () => view?.destroy()
  })
  createEffect(options, (next) => {
    view?.update(next)
  })
  return (
    <div data-slot="globe" role="img" aria-label={props.label ?? "Earth"}>
      <canvas ref={canvas} aria-hidden="true" />
      {props.marker !== false && <span data-sd-globe-marker="" aria-hidden="true" />}
    </div>
  )
}
