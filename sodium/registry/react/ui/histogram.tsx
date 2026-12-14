"use client"
import { useMemo, useState, type CSSProperties } from "react"
import { Slider, SliderControl, SliderThumb, SliderTrack } from "@ui-sdk/react/slider"
import { histogramLayout, type HistogramProps } from "@/lib/sodium-histogram"
import "./histogram.css"

export type { HistogramProps } from "@/lib/sodium-histogram"
export type { Distribution, DistributionBin } from "@/lib/sodium-distribution"

export function Histogram(props: HistogramProps) {
  const { samples, bins, unit, formatValue } = props
  const layout = useMemo(
    () => histogramLayout({ samples, bins, unit, formatValue }),
    [samples, bins, unit, formatValue],
  )
  const [local, setLocal] = useState(props.defaultValue)
  const [hover, setHover] = useState<number>()
  const selected = layout.index(props.value ?? local)
  const active = layout.index(hover ?? selected)
  const current = layout.bars[active]
  const marker = layout.markerPosition(props.marker)
  const change = (next: number) => {
    setHover(undefined)
    if (next === selected) return
    if (props.value === undefined) setLocal(next)
    props.onValueChange?.(next, layout.bars[next].bin)
  }

  return (
    <div data-slot="histogram" role="group" aria-label={props.label}>
      {current ? (
        <>
          <div data-slot="histogram-readout">
            <strong>{current.range}</strong>
            <span>
              {current.amount} · {current.share}
            </span>
          </div>
          <div data-sd-histogram-plot="" style={{ "--sd-bin-count": layout.bars.length } as CSSProperties}>
            <Slider<number>
              value={selected}
              min={0}
              max={Math.max(1, layout.bars.length - 1)}
              step={1}
              largeStep={5}
              disabled={layout.bars.length < 2}
              format={layout.describe}
              onValueChange={change}
            >
              <SliderControl
                onPointerLeave={() => setHover(undefined)}
                onPointerDown={() => setHover(undefined)}
                onKeyDown={() => setHover(undefined)}
              >
                {layout.bars.map((bar, i) => (
                  <span
                    key={i}
                    data-slot="histogram-bin"
                    data-active={i === active ? "" : undefined}
                    aria-hidden="true"
                    onPointerEnter={(event) => {
                      if (event.pointerType !== "touch" && !event.buttons) setHover(i)
                    }}
                  >
                    <span style={{ transform: `scaleY(${bar.height})` }} />
                  </span>
                ))}
                <div data-sd-histogram-track="">
                  <SliderTrack>
                    <SliderThumb aria-label={props.label} />
                  </SliderTrack>
                </div>
              </SliderControl>
            </Slider>
            {marker !== undefined && (
              <span
                data-slot="histogram-marker"
                aria-hidden="true"
                style={{ transform: `translateX(${marker * 100}cqi)` }}
              />
            )}
          </div>
          <div data-sd-histogram-axis="" aria-hidden="true">
            <span>{layout.start}</span>
            {layout.bars.length > 1 && <span>{layout.end}</span>}
          </div>
        </>
      ) : (
        <span data-sd-histogram-empty="">No samples</span>
      )}
    </div>
  )
}
