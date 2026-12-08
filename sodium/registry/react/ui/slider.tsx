"use client"
import type { ComponentProps } from "react"
import {
  Slider as SliderPrimitive,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
  SliderValue,
} from "@ui-sdk/react/slider"
import "./slider.css"

type SliderProps = ComponentProps<typeof SliderPrimitive> & {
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
function Slider({ label, thumbLabels, showValue, children: _, ...props }: SliderProps) {
  const value = props.value ?? props.defaultValue
  const count = Array.isArray(value) ? value.length : 1

  return (
    <SliderPrimitive {...props}>
      {(label || showValue) && (
        <div data-sd-slider-head="">
          {label && (
            <span data-sd-slider-label="" aria-hidden="true">
              {label}
            </span>
          )}
          {showValue && <SliderValue />}
        </div>
      )}
      <SliderControl>
        <SliderTrack>
          <SliderIndicator />
          {Array.from({ length: count }, (_, i) => (
            <SliderThumb key={i} index={i} aria-label={thumbLabels?.[i] ?? label} />
          ))}
        </SliderTrack>
      </SliderControl>
    </SliderPrimitive>
  )
}

export { Slider }
export type { SliderProps }
