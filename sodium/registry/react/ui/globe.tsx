"use client"
import { useEffect, useRef } from "react"
import { mountGlobe, type GlobeProps } from "@/lib/sodium-globe"
import "./globe.css"

export type { GlobeProps, GlobePoint } from "@/lib/sodium-globe"
export { isDaylight } from "@/lib/sodium-globe"

export function Globe(props: GlobeProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const view = useRef<ReturnType<typeof mountGlobe>>(undefined)
  useEffect(() => {
    if (!canvas.current) return
    view.current = mountGlobe(canvas.current, props)
    return () => view.current?.destroy()
  }, [])
  useEffect(() => {
    view.current?.update(props)
  }, [props])
  return (
    <div data-slot="globe" role="img" aria-label={props.label ?? "Earth"}>
      <canvas ref={canvas} aria-hidden="true" />
      {props.marker !== false && <span data-sd-globe-marker="" aria-hidden="true" />}
    </div>
  )
}
