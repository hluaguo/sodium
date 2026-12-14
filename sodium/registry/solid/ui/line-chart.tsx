import { createMemo, createSignal, For, Show } from "solid-js"
import { Slider, SliderControl, SliderThumb, SliderTrack } from "@ui-sdk/solid/slider"
import { lineChartLayout, linePreview, type LineChartProps } from "@/lib/sodium-line-chart"
import "./line-chart.css"

export type { LineChartProps, LinePoint } from "@/lib/sodium-line-chart"

export function LineChart(props: LineChartProps) {
  const layout = createMemo(() => lineChartLayout(props))
  const [local, setLocal] = createSignal(() => props.defaultValue)
  const [hover, setHover] = createSignal<number>()
  const selected = () => layout().index(props.value ?? local())
  const active = createMemo(() => layout().read(hover() ?? selected()))
  const clear = () => setHover(undefined)
  const change = (next: number) => {
    clear()
    if (next === selected()) return
    if (props.value === undefined) setLocal(next)
    props.onValueChange?.(next, props.points[next])
  }
  return (
    <div data-slot="line-chart" role="group" aria-label={props.label}>
      <Show when={!layout().empty && active()} fallback={<span data-sd-line-empty="">No readings</span>}>
        {(at) => (
          <>
            <div data-slot="line-chart-readout">
              <span>
                <i aria-hidden="true" />
                {props.label} <strong>{at().value}</strong>
              </span>
              <Show when={layout().previous}>
                <span data-comparison="">
                  <i aria-hidden="true" />
                  {layout().comparisonLabel} <strong>{at().comparison}</strong>
                </span>
              </Show>
              <span data-sd-line-label="">{at().point.label}</span>
            </div>
            <div data-sd-line-grid="" dir="ltr">
              <div data-sd-line-axis="" aria-hidden="true">
                <For each={layout().ticks} keyed={false}>
                  {(tick) => <span>{tick().label}</span>}
                </For>
              </div>
              <Slider<number>
                value={selected()}
                min={0}
                max={Math.max(1, layout().length - 1)}
                step={1}
                largeStep={5}
                disabled={layout().length < 2}
                format={layout().describe}
                onValueChange={change}
              >
                <SliderControl
                  onPointerMove={(event) => setHover(linePreview(event, layout().plot.indexAt))}
                  onPointerLeave={clear}
                  onPointerDown={clear}
                  onPointerCancel={clear}
                  onKeyDown={clear}
                >
                  <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
                    <For each={layout().ticks} keyed={false}>
                      {(tick) => <path data-sd-guide="" d={"M0 " + tick().y + "H100"} />}
                    </For>
                    <Show when={props.area}>
                      <path data-slot="line-chart-area" d={layout().plot.area} />
                    </Show>
                    <Show when={layout().previous}>
                      {(previous) => (
                        <>
                          <path data-slot="line-chart-comparison" d={previous().line} />
                          <path data-sd-dots="" data-comparison="" d={previous().dots} />
                        </>
                      )}
                    </Show>
                    <path data-slot="line-chart-line" d={layout().plot.line} />
                    <path data-sd-dots="" d={layout().plot.dots} />
                  </svg>
                  <div data-slot="line-chart-cursor" aria-hidden="true" style={{ left: at().x + "%" }}>
                    <Show when={at().otherY !== undefined}>
                      <span data-comparison="" style={{ top: at().otherY + "%" }} />
                    </Show>
                    <Show when={at().y !== undefined}>
                      <span style={{ top: at().y + "%" }} />
                    </Show>
                  </div>
                  <SliderTrack>
                    <SliderThumb aria-label={props.label} />
                  </SliderTrack>
                </SliderControl>
              </Slider>
              <div data-sd-line-labels="" aria-hidden="true">
                <For each={layout().labels} keyed={false}>
                  {(item) => <span style={{ left: item().x + "%" }}>{item().label}</span>}
                </For>
              </div>
            </div>
          </>
        )}
      </Show>
    </div>
  )
}
