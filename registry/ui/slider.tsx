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

type SliderProps = Parameters<typeof SliderPrimitive>[0] & {
  /** Visible label. Names a single thumb for screen readers and agents. */
  label?: string
  /** Names for each thumb of a range, like `["Minimum price", "Maximum price"]`. */
  thumbLabels?: string[]
  /** Show the current value beside the label. */
  showValue?: boolean
}

/**
 * Pick a number, or a range with an array value like `[20, 80]`. Track,
 * indicator and thumbs are built in; one thumb per value.
 */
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
          <SliderIndicator />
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
