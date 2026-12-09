import { For, omit, Show } from "solid-js"
import type { JSX } from "@solidjs/web"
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
} from "@ui-sdk/solid/color-picker"
import "./color-picker.css"

type ColorPickerProps = Parameters<typeof ColorPickerPrimitive>[0] & {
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
function ColorPicker(props: ColorPickerProps) {
  const rest = omit(props, "label", "alpha", "presets", "eyeDropper", "children")
  return (
    <ColorPickerPrimitive aria-label={props.label} data-sd-space={props.space ?? "hsv"} {...rest}>
      <Show when={props.children === undefined} fallback={props.children as JSX.Element}>
        <>
          <ColorPickerArea>
            <Show when={props.space === "oklch"}>
              <ColorPickerAreaCanvas />
            </Show>
            <ColorPickerAreaThumb />
          </ColorPickerArea>
          <ColorPickerSlider channel="hue">
            <ColorPickerSliderThumb />
          </ColorPickerSlider>
          <Show when={props.alpha}>
            <ColorPickerSlider channel="alpha">
              <ColorPickerSliderThumb />
            </ColorPickerSlider>
          </Show>
          <div data-sd-color-row="">
            <ColorPickerSwatch />
            <ColorPickerInput aria-label={`${props.label ?? "Color"} value`} spellcheck="false" />
            <Show when={props.eyeDropper}>
              <ColorPickerEyeDropper aria-label="Pick from screen">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path d="m12 9-8.4 8.4a2 2 0 0 0-.6 1.4V21h2.2a2 2 0 0 0 1.4-.6L15 12" />
                  <path d="m18 9 .4.4a1 1 0 1 1-3 3l-3.8-3.8a1 1 0 1 1 3-3l.4.4 3.4-3.4a1 1 0 1 1 3 3z" />
                </svg>
              </ColorPickerEyeDropper>
            </Show>
          </div>
          <Show when={props.presets?.length}>
            <ColorPickerSwatches aria-label="Presets">
              <For each={props.presets}>{(preset) => <ColorPickerSwatchItem value={preset} />}</For>
            </ColorPickerSwatches>
          </Show>
        </>
      </Show>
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
