import { createMemo, createSignal, Repeat, Show } from "solid-js"
import { Slider, SliderControl, SliderThumb, SliderTrack } from "@ui-sdk/solid/slider"
import { histogramLayout, type HistogramProps } from "@/lib/sodium-histogram"
import "./histogram.css"

export type { HistogramProps } from "@/lib/sodium-histogram"
export type { Distribution, DistributionBin } from "@/lib/sodium-distribution"

export function Histogram(props: HistogramProps) {
  const layout = createMemo(() => histogramLayout(props))
  const [local, setLocal] = createSignal(() => props.defaultValue)
  const [hover, setHover] = createSignal<number>()
  const selected = () => layout().index(props.value ?? local())
  const active = () => layout().index(hover() ?? selected())
  const bar = () => layout().bars[active()]
  const marker = () => layout().markerPosition(props.marker)
  const change = (next: number) => {
    setHover(undefined)
    if (next === selected()) return
    if (props.value === undefined) setLocal(next)
    props.onValueChange?.(next, layout().bars[next].bin)
  }

  return (
    <div data-slot="histogram" role="group" aria-label={props.label}>
      <Show when={bar()} fallback={<span data-sd-histogram-empty="">No samples</span>}>
        {(current) => (
          <>
            <div data-slot="histogram-readout">
              <strong>{current().range}</strong>
              <span>
                {current().amount} · {current().share}
              </span>
            </div>
            <div data-sd-histogram-plot="" style={{ "--sd-bin-count": layout().bars.length }}>
              <Slider<number>
                value={selected()}
                min={0}
                max={Math.max(1, layout().bars.length - 1)}
                step={1}
                largeStep={5}
                disabled={layout().bars.length < 2}
                format={layout().describe}
                onValueChange={change}
              >
                <SliderControl
                  onPointerLeave={() => setHover(undefined)}
                  onPointerDown={() => setHover(undefined)}
                  onKeyDown={() => setHover(undefined)}
                >
                  <Repeat count={layout().bars.length}>
                    {(i) => (
                      <span
                        data-slot="histogram-bin"
                        data-active={i === active() ? "" : undefined}
                        aria-hidden="true"
                        onPointerEnter={(event) => {
                          if (event.pointerType !== "touch" && !event.buttons) setHover(i)
                        }}
                      >
                        <span style={{ transform: `scaleY(${layout().bars[i].height})` }} />
                      </span>
                    )}
                  </Repeat>
                  <div data-sd-histogram-track="">
                    <SliderTrack>
                      <SliderThumb aria-label={props.label} />
                    </SliderTrack>
                  </div>
                </SliderControl>
              </Slider>
              <Show when={marker() !== undefined}>
                <span
                  data-slot="histogram-marker"
                  aria-hidden="true"
                  style={{ transform: `translateX(${marker()! * 100}cqi)` }}
                />
              </Show>
            </div>
            <div data-sd-histogram-axis="" aria-hidden="true">
              <span>{layout().start}</span>
              <Show when={layout().bars.length > 1}>
                <span>{layout().end}</span>
              </Show>
            </div>
          </>
        )}
      </Show>
    </div>
  )
}
