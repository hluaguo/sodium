import { createSignal, omit, Repeat } from "solid-js"
import { Slider, SliderControl, SliderTrack, SliderIndicator, SliderThumb, SliderValue } from "@ui-sdk/solid/slider"
import { elasticDrag } from "@/lib/sodium-elastic-slider"
import "./elastic-slider.css"

export type ElasticSliderProps = Omit<Parameters<typeof Slider<number>>[0], "children" | "orientation"> & {
  label: string
  unit?: string
  ticks?: number
}

export function ElasticSlider(props: ElasticSliderProps) {
  const rest = omit(props, "label", "unit", "ticks")
  const [stretch, setStretch] = createSignal({ shift: 0, scale: 1 })
  const [dragging, setDragging] = createSignal(false)
  let pointer: number | undefined
  const reset = () => {
    pointer = undefined
    setDragging(false)
    setStretch({ shift: 0, scale: 1 })
  }
  return (
    <div
      data-slot="elastic-slider"
      data-dragging={dragging() ? "" : undefined}
      style={{ "--sd-elastic-shift": `${stretch().shift}px`, "--sd-elastic-scale": stretch().scale }}
    >
      <Slider<number> {...rest} orientation="horizontal">
        <div data-sd-elastic-head="">
          <span>{props.label}</span>
          <SliderValue>{(state) => `${state.text}${props.unit ?? ""}`}</SliderValue>
        </div>
        <SliderControl
          onPointerDown={(event) => {
            if (props.disabled || props.readOnly || event.button !== 0) return
            pointer = event.pointerId
            setDragging(true)
            setStretch(elasticDrag(event.currentTarget, event))
          }}
          onPointerMove={(event) => {
            if (pointer === event.pointerId) setStretch(elasticDrag(event.currentTarget, event))
          }}
          onPointerUp={reset}
          onPointerCancel={reset}
          onLostPointerCapture={reset}
        >
          <SliderTrack>
            <div data-sd-elastic-rail="" aria-hidden="true">
              <SliderIndicator />
            </div>
            <SliderThumb aria-label={props.label} />
          </SliderTrack>
        </SliderControl>
        <div data-sd-elastic-ticks="" aria-hidden="true">
          <Repeat count={Math.max(2, Math.min(101, Math.round(props.ticks ?? 21)))}>
            {(i) => <i data-major={i % 5 === 0 ? "" : undefined} />}
          </Repeat>
        </div>
      </Slider>
    </div>
  )
}
