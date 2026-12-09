"use client"
import type { ComponentProps } from "react"
import {
  ColorPicker as ColorPickerPrimitive,
  ColorPickerArea,
  ColorPickerAreaCanvas,
  ColorPickerAreaThumb,
  ColorPickerChannelInput,
  ColorPickerEyeDropper,
  ColorPickerInput,
  ColorPickerSlider,
  ColorPickerSliderThumb,
  ColorPickerSwatch,
  ColorPickerSwatches,
  ColorPickerSwatchItem,
  createColorPickerController,
} from "@ui-sdk/react/color-picker"
import "./color-picker.css"

type ColorPickerProps = ComponentProps<typeof ColorPickerPrimitive> & {
  /** Names the picker for screen readers and agents. */
  label?: string
  /** Add an opacity slider. Defaults to `false`. */
  alpha?: boolean
  /** Preset colors, as any CSS color. */
  presets?: string[]
  /** Show a button that picks from the screen, where the browser can. Defaults to `false`. */
  eyeDropper?: boolean
}

/**
 * Choose a color from an area, a hue slider, typed CSS or presets. Pass
 * `children` instead to compose the exported parts yourself.
 */
function ColorPicker({ label, alpha, presets, eyeDropper, children, ...props }: ColorPickerProps) {
  return (
    <ColorPickerPrimitive aria-label={label} data-sd-space={props.space ?? "hsv"} {...props}>
      {children ?? (
        <>
          <ColorPickerArea>
            {props.space === "oklch" && <ColorPickerAreaCanvas />}
            <ColorPickerAreaThumb />
          </ColorPickerArea>
          <ColorPickerSlider channel="hue">
            <ColorPickerSliderThumb />
          </ColorPickerSlider>
          {alpha && (
            <ColorPickerSlider channel="alpha">
              <ColorPickerSliderThumb />
            </ColorPickerSlider>
          )}
          <div data-sd-color-row="">
            <ColorPickerSwatch />
            <ColorPickerInput aria-label={`${label ?? "Color"} value`} spellCheck={false} />
            {eyeDropper && (
              <ColorPickerEyeDropper aria-label="Pick from screen">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m12 9-8.4 8.4a2 2 0 0 0-.6 1.4V21h2.2a2 2 0 0 0 1.4-.6L15 12" />
                  <path d="m18 9 .4.4a1 1 0 1 1-3 3l-3.8-3.8a1 1 0 1 1 3-3l.4.4 3.4-3.4a1 1 0 1 1 3 3z" />
                </svg>
              </ColorPickerEyeDropper>
            )}
          </div>
          {presets?.length ? (
            <ColorPickerSwatches aria-label="Presets">
              {presets.map((preset) => (
                <ColorPickerSwatchItem key={preset} value={preset} />
              ))}
            </ColorPickerSwatches>
          ) : null}
        </>
      )}
    </ColorPickerPrimitive>
  )
}

export {
  ColorPicker,
  ColorPickerArea,
  ColorPickerAreaCanvas,
  ColorPickerAreaThumb,
  ColorPickerChannelInput,
  ColorPickerEyeDropper,
  ColorPickerInput,
  ColorPickerSlider,
  ColorPickerSliderThumb,
  ColorPickerSwatch,
  ColorPickerSwatches,
  ColorPickerSwatchItem,
  createColorPickerController,
}
export type { ColorPickerProps }
