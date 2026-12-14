"use client"
import { useMemo, useState } from "react"
import { Slider, SliderControl, SliderThumb, SliderTrack } from "@ui-sdk/react/slider"
import { lineChartLayout, linePreview, type LineChartProps } from "@/lib/sodium-line-chart"
import "./line-chart.css"

export type { LineChartProps, LinePoint } from "@/lib/sodium-line-chart"

export function LineChart(props: LineChartProps) {
  const { points, label, comparisonLabel, zeroBased, formatValue } = props
  const layout = useMemo(
    () => lineChartLayout({ points, label, comparisonLabel, zeroBased, formatValue }),
    [points, label, comparisonLabel, zeroBased, formatValue],
  )
  const [local, setLocal] = useState(props.defaultValue)
  const [hover, setHover] = useState<number>()
  const selected = layout.index(props.value ?? local)
  const at = layout.read(hover ?? selected)
  const clear = () => setHover(undefined)
  const change = (next: number) => {
    clear()
    if (next === selected) return
    if (props.value === undefined) setLocal(next)
    props.onValueChange?.(next, points[next])
  }
  return (
    <div data-slot="line-chart" role="group" aria-label={label}>
      {!layout.empty && at ? (
        <>
          <div data-slot="line-chart-readout">
            <span>
              <i aria-hidden="true" />
              {label} <strong>{at.value}</strong>
            </span>
            {layout.previous && (
              <span data-comparison="">
                <i aria-hidden="true" />
                {layout.comparisonLabel} <strong>{at.comparison}</strong>
              </span>
            )}
            <span data-sd-line-label="">{at.point.label}</span>
          </div>
          <div data-sd-line-grid="" dir="ltr">
            <div data-sd-line-axis="" aria-hidden="true">
              {layout.ticks.map((tick) => (
                <span key={tick.y}>{tick.label}</span>
              ))}
            </div>
            <Slider<number>
              value={selected}
              min={0}
              max={Math.max(1, layout.length - 1)}
              step={1}
              largeStep={5}
              disabled={layout.length < 2}
              format={layout.describe}
              onValueChange={change}
            >
              <SliderControl
                onPointerMove={(event) => setHover(linePreview(event, layout.plot.indexAt))}
                onPointerLeave={clear}
                onPointerDown={clear}
                onPointerCancel={clear}
                onKeyDown={clear}
              >
                <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
                  {layout.ticks.map((tick) => (
                    <path key={tick.y} data-sd-guide="" d={"M0 " + tick.y + "H100"} />
                  ))}
                  {props.area && <path data-slot="line-chart-area" d={layout.plot.area} />}
                  {layout.previous && (
                    <>
                      <path data-slot="line-chart-comparison" d={layout.previous.line} />
                      <path data-sd-dots="" data-comparison="" d={layout.previous.dots} />
                    </>
                  )}
                  <path data-slot="line-chart-line" d={layout.plot.line} />
                  <path data-sd-dots="" d={layout.plot.dots} />
                </svg>
                <div data-slot="line-chart-cursor" aria-hidden="true" style={{ left: at.x + "%" }}>
                  {at.otherY !== undefined && <span data-comparison="" style={{ top: at.otherY + "%" }} />}
                  {at.y !== undefined && <span style={{ top: at.y + "%" }} />}
                </div>
                <SliderTrack>
                  <SliderThumb aria-label={label} />
                </SliderTrack>
              </SliderControl>
            </Slider>
            <div data-sd-line-labels="" aria-hidden="true">
              {layout.labels.map((item) => (
                <span key={item.x} style={{ left: item.x + "%" }}>
                  {item.label}
                </span>
              ))}
            </div>
          </div>
        </>
      ) : (
        <span data-sd-line-empty="">No readings</span>
      )}
    </div>
  )
}
