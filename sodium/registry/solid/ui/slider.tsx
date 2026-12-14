import type { JSX } from "@solidjs/web"
import { omit, Repeat, Show } from "solid-js"
import {
  Slider as SliderPrimitive,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
  SliderValue,
} from "@ui-sdk/solid/slider"
import "./slider.css"

type SliderProps = Omit<Parameters<typeof SliderPrimitive>[0], "children"> & {
  children?: JSX.Element
  label?: string
  thumbLabels?: string[]
  showValue?: boolean
}

function Slider(props: SliderProps) {
  const rest = omit(props, "label", "thumbLabels", "showValue", "children")
  const count = () => {
    const value = props.value ?? props.defaultValue
    return Array.isArray(value) ? value.length : 1
  }

  return (
    <SliderPrimitive {...rest}>
      <Show when={props.label || props.showValue}>
        <div data-sd-slider-head>
          <Show when={props.label}>
            <span data-sd-slider-label aria-hidden="true">
              {props.label}
            </span>
          </Show>
          <Show when={props.showValue}>
            <SliderValue />
          </Show>
        </div>
      </Show>
      <SliderControl>
        <SliderTrack>
          {props.children ?? <SliderIndicator />}
          <Repeat count={count()}>
            {(i) => <SliderThumb index={i} aria-label={props.thumbLabels?.[i] ?? props.label} />}
          </Repeat>
        </SliderTrack>
      </SliderControl>
    </SliderPrimitive>
  )
}

export { Slider }
export type { SliderProps }
