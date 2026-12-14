"use client"
import type { ComponentProps, ReactNode } from "react"
import {
  Slider as SliderPrimitive,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
  SliderValue,
} from "@ui-sdk/react/slider"
import "./slider.css"

type SliderProps = Omit<ComponentProps<typeof SliderPrimitive>, "children"> & {
  children?: ReactNode
  label?: string
  thumbLabels?: string[]
  showValue?: boolean
}

function Slider({ label, thumbLabels, showValue, children, ...props }: SliderProps) {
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
          {children ?? <SliderIndicator />}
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
