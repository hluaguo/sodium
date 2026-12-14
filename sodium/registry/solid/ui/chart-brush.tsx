import { createMemo, createSignal, Show } from "solid-js"
import { Slider, SliderControl, SliderThumb, SliderTrack } from "@ui-sdk/solid/slider"
import { brushLayout, panBrush, type BrushRange, type ChartBrushProps } from "@/lib/sodium-chart-brush"
import "./chart-brush.css"

export type { BrushPoint, BrushRange, ChartBrushProps } from "@/lib/sodium-chart-brush"

export function ChartBrush(props: ChartBrushProps) {
  const layout = createMemo(() => brushLayout(props.points, props.minPoints))
  const [local, setLocal] = createSignal(() => props.defaultValue)
  const range = createMemo(() => layout().normalize(props.value ?? local()))
  const left = () => layout().plot.x(range()[0]) + "%"
  const right = () => 100 - layout().plot.x(range()[1]) + "%"
  const disabled = () => props.disabled || layout().max === layout().gap
  const change = (next: BrushRange) => {
    if (props.value === undefined) setLocal(next)
    props.onValueChange?.(next)
  }
  return (
    <div data-slot="chart-brush" data-disabled={disabled() ? "" : undefined}>
      <Show
        when={layout().max > 0}
        fallback={<span data-sd-brush-empty="">{props.points[0]?.label ?? "No readings"}</span>}
      >
        <>
          <Show when={props.showLabels !== false}>
            <div data-slot="chart-brush-readout">
              <span>{props.label}</span>
              <span>
                {layout().format(range()[0])} – {layout().format(range()[1])}
              </span>
            </div>
          </Show>
          <div data-sd-brush-plot="" dir="ltr">
            <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
              <path data-sd-brush-line="" d={layout().plot.line} />
              <path data-sd-brush-dots="" d={layout().plot.dots} />
              <g style={{ "clip-path": "inset(0 " + right() + " 0 " + left() + ")" }}>
                <path data-sd-brush-area="" d={layout().plot.area} />
                <path data-sd-brush-line="" d={layout().plot.line} />
                <path data-sd-brush-dots="" d={layout().plot.dots} />
              </g>
            </svg>
            <Slider<number[]>
              aria-label={props.label}
              value={range()}
              min={0}
              max={layout().max}
              minStepsBetweenThumbs={layout().gap}
              step={1}
              largeStep={5}
              format={layout().format}
              disabled={disabled()}
              onValueChange={(next) => change(layout().normalize(next))}
              onValueCommit={(next) => props.onValueCommit?.(layout().normalize(next))}
            >
              <SliderControl>
                <SliderTrack>
                  <SliderThumb data-edge="start" index={0} aria-label={props.label + " start"} />
                  <SliderThumb data-edge="end" index={1} aria-label={props.label + " end"} />
                </SliderTrack>
              </SliderControl>
            </Slider>
            <span
              data-slot="chart-brush-window"
              aria-hidden="true"
              data-fixed={disabled() || (range()[0] === 0 && range()[1] === layout().max) ? "" : undefined}
              style={{ left: left(), right: right() }}
              onPointerDown={(event) => {
                if (!disabled()) panBrush(event, range(), layout().max, change, props.onValueCommit)
              }}
            />
          </div>
        </>
      </Show>
    </div>
  )
}
