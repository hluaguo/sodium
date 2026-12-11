"use client"

import { useRef, useState, type CSSProperties } from "react"
import { Slider, SliderControl, SliderTrack, SliderIndicator, SliderThumb, SliderValue } from "@ui-sdk/react/slider"
import { elasticDrag } from "@/lib/sodium-elastic-slider"
import "./elastic-slider.css"

export type ElasticSliderProps = Omit<Parameters<typeof Slider<number>>[0], "children" | "orientation"> & {
  label: string
  unit?: string
  ticks?: number
}

export function ElasticSlider({ label, unit, ticks, ...props }: ElasticSliderProps) {
  const [stretch, setStretch] = useState({ shift: 0, scale: 1 })
  const [dragging, setDragging] = useState(false)
  const pointer = useRef<number | undefined>(undefined)
  const reset = () => {
    pointer.current = undefined
    setDragging(false)
    setStretch({ shift: 0, scale: 1 })
  }
  return (
    <div
      data-slot="elastic-slider"
      data-dragging={dragging ? "" : undefined}
      style={{ "--sd-elastic-shift": `${stretch.shift}px`, "--sd-elastic-scale": stretch.scale } as CSSProperties}
    >
      <Slider<number> {...props} orientation="horizontal">
        <div data-sd-elastic-head="">
          <span>{label}</span>
          <SliderValue>{(state) => `${state.text}${unit ?? ""}`}</SliderValue>
        </div>
        <SliderControl
          onPointerDown={(event) => {
            if (props.disabled || props.readOnly || event.button !== 0) return
            pointer.current = event.pointerId
            setDragging(true)
            setStretch(elasticDrag(event.currentTarget, event.nativeEvent))
          }}
          onPointerMove={(event) => {
            if (pointer.current === event.pointerId) setStretch(elasticDrag(event.currentTarget, event.nativeEvent))
          }}
          onPointerUp={reset}
          onPointerCancel={reset}
          onLostPointerCapture={reset}
        >
          <SliderTrack>
            <div data-sd-elastic-rail="" aria-hidden="true">
              <SliderIndicator />
            </div>
            <SliderThumb aria-label={label} />
          </SliderTrack>
        </SliderControl>
        <div data-sd-elastic-ticks="" aria-hidden="true">
          {Array.from({ length: Math.max(2, Math.min(101, Math.round(ticks ?? 21))) }, (_, i) => (
            <i key={i} data-major={i % 5 === 0 ? "" : undefined} />
          ))}
        </div>
      </Slider>
    </div>
  )
}
