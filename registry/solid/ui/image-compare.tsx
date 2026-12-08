import { createSignal, For } from "solid-js"
import type { JSX } from "@solidjs/web"
import { Slider, SliderControl, SliderTrack, SliderThumb } from "@ui-sdk/solid/slider"
import { Button } from "./button"
import "./image-compare.css"

const presets = [25, 50, 75]

export type ImageCompareProps = {
  before?: () => JSX.Element
  after?: () => JSX.Element
  defaultValue?: number
  onValueChange?: (value: number) => void
}

function Plate(props: { shaded?: boolean }) {
  return (
    <svg
      viewBox="0 0 360 220"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      aria-hidden="true"
    >
      <path
        d="M0 176 180 72 360 176M0 202 180 98 360 202M44 220 224 116M136 220 316 116M224 220 44 116M316 220 136 116"
        opacity=".18"
      />
      <path d="M72 128 180 66 288 128 180 190Z" fill={props.shaded ? "var(--sd-accent)" : "none"} />
      <path d="M72 68 180 6 288 68 180 130Z" fill={props.shaded ? "var(--sd-surface)" : "none"} />
      <path d="M72 68 180 130 180 190 72 128Z" fill={props.shaded ? "var(--sd-muted-fg)" : "none"} />
      <path d="M180 130 288 68 288 128 180 190Z" fill={props.shaded ? "var(--sd-input)" : "none"} />
      <path
        d="M99 84v60M126 99v60M153 115v60M207 115v60M234 99v60M261 84v60M72 98l108 62 108-62M99 53l108 62M126 37l108 62M153 22l108 62M99 84 207 22M126 99 234 37M153 115 261 53"
        opacity={props.shaded ? ".4" : ".8"}
      />
    </svg>
  )
}

export function ImageCompare(props: ImageCompareProps) {
  const [value, setValue] = createSignal(() => props.defaultValue ?? 50)
  const change = (next: number) => {
    setValue(next)
    props.onValueChange?.(next)
  }
  return (
    <div data-slot="image-compare" data-sodium-block="">
      <div data-sd-image-compare-bar="">
        <span data-sd-image-compare-title="">Architectural study</span>
        <output data-sd-image-compare-value="">{value()}%</output>
      </div>
      <div data-sd-image-compare-stage="" style={{ "--_compare": value() }}>
        <div data-sd-image-compare-art="">{props.before ? props.before() : <Plate />}</div>
        <div data-sd-image-compare-clip="">
          <div data-sd-image-compare-art="" data-after="">
            {props.after ? props.after() : <Plate shaded />}
          </div>
        </div>
        <span data-sd-image-compare-caption="" data-side="before">
          Before
        </span>
        <span data-sd-image-compare-caption="" data-side="after">
          After
        </span>
        <Slider value={value()} onValueChange={change} min={0} max={100} step={1} data-sd-image-compare-slider="">
          <SliderControl>
            <SliderTrack>
              <SliderThumb aria-label="Comparison position">
                <span data-sd-image-compare-handle="" aria-hidden="true">
                  <span data-sd-image-compare-ring="">‹ ›</span>
                </span>
              </SliderThumb>
            </SliderTrack>
          </SliderControl>
        </Slider>
      </div>
      <div data-sd-image-compare-controls="" role="group" aria-label="Comparison presets">
        <For each={presets}>
          {(preset) => (
            <Button
              size="sm"
              variant={value() === preset ? "primary" : "ghost"}
              aria-pressed={value() === preset ? "true" : "false"}
              onClick={() => change(preset)}
            >
              {preset}%
            </Button>
          )}
        </For>
      </div>
    </div>
  )
}
