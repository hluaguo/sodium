"use client"
import { useEffect, useRef, useState, type ReactNode, type CSSProperties } from "react"
import { Slider, SliderControl, SliderTrack, SliderThumb } from "@ui-sdk/react/slider"
import { SegmentedControl, SegmentedControlItem } from "./segmented-control"
import { comparisonValue, comparisonAt, cancelComparisonHint, observeComparison } from "@/lib/sodium-image-compare"
import "./image-compare.css"

type ComparisonPlate = { src: string; alt: string } | (() => ReactNode)

export type ImageCompareProps = {
  style?: CSSProperties
  before?: ComparisonPlate
  after?: ComparisonPlate
  beforeLabel?: string
  afterLabel?: string
  title?: string
  value?: number
  defaultValue?: number
  onValueChange?: (value: number) => void
  orientation?: "horizontal" | "vertical"
  mode?: "drag" | "hover"
  presets?: boolean
  label?: string
  hint?: boolean
}

function Plate(props: { shaded?: boolean }) {
  return (
    <svg
      viewBox="0 0 360 220"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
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

function Artwork(props: { plate?: ComparisonPlate; shaded?: boolean }) {
  return typeof props.plate === "function" ? (
    props.plate()
  ) : props.plate ? (
    <img src={props.plate.src} alt={props.plate.alt} draggable="false" />
  ) : (
    <Plate shaded={props.shaded} />
  )
}

export function ImageCompare(props: ImageCompareProps) {
  const [internal, setInternal] = useState(() => comparisonValue(props.defaultValue ?? 50))
  const value = comparisonValue(props.value ?? internal)
  const beforeLabel = props.beforeLabel ?? "Before"
  const afterLabel = props.afterLabel ?? "After"
  const label = props.label ?? "Comparison position"
  const orientation = props.orientation ?? "horizontal"
  const stageRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (stageRef.current) return observeComparison(stageRef.current)
  }, [])

  const change = (next: number, following = false) => {
    const stage = stageRef.current
    if (!stage) return
    cancelComparisonHint(stage)
    stage.toggleAttribute("data-following", following)
    if (next === value) return
    if (props.value === undefined) setInternal(next)
    props.onValueChange?.(next)
  }
  const hover = (event: React.PointerEvent<HTMLDivElement>) => {
    if (
      props.mode === "hover" &&
      event.pointerType !== "touch" &&
      event.buttons === 0 &&
      matchMedia("(hover: hover) and (pointer: fine)").matches
    ) {
      change(comparisonAt(event.currentTarget, event.nativeEvent), true)
    }
  }

  return (
    <div data-slot="image-compare" data-sodium-block="" style={props.style}>
      {props.title && (
        <div data-sd-image-compare-bar="">
          <span data-sd-image-compare-title="">{props.title}</span>
          <output data-sd-image-compare-value="">{value}%</output>
        </div>
      )}
      <div
        ref={stageRef}
        data-sd-image-compare-stage=""
        data-orientation={orientation}
        data-mode={props.mode ?? "drag"}
        data-hint={props.hint ? "" : undefined}
        style={{ "--_compare": value } as CSSProperties}
        role="group"
        aria-label={props.title ?? label}
        onPointerMove={hover}
        onPointerLeave={(event) => event.currentTarget.removeAttribute("data-following")}
        onPointerDown={(event) => event.currentTarget.removeAttribute("data-following")}
      >
        <div data-sd-image-compare-viewport="">
          <div data-sd-image-compare-art="">
            <Artwork plate={props.before} />
            <span data-sd-image-compare-caption="" data-side="before" aria-hidden="true">
              {beforeLabel}
            </span>
          </div>
          <div data-sd-image-compare-clip="">
            <div data-sd-image-compare-art="" data-after="">
              <Artwork plate={props.after} shaded />
              <span data-sd-image-compare-caption="" data-side="after" aria-hidden="true">
                {afterLabel}
              </span>
            </div>
          </div>
          <div data-sd-image-compare-divider="" aria-hidden="true" />
        </div>
        <Slider
          value={value}
          onValueChange={(next, details) => change(Number(next), details.reason === "drag")}
          min={0}
          max={100}
          step={1}
          largeStep={10}
          orientation={orientation}
          format={(next) => `${next}% ${beforeLabel.toLowerCase()}, ${100 - next}% ${afterLabel.toLowerCase()}`}
          data-sd-image-compare-slider=""
        >
          <SliderControl>
            <SliderTrack>
              <SliderThumb aria-label={label}>
                <span data-sd-image-compare-ring="" aria-hidden="true">
                  <svg
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m6 4-4 4 4 4m4-8 4 4-4 4" />
                  </svg>
                </span>
              </SliderThumb>
            </SliderTrack>
          </SliderControl>
        </Slider>
      </div>
      {props.presets !== false && (
        <div data-sd-image-compare-controls="">
          <SegmentedControl
            aria-label={props.label ? `${props.label} view` : "Comparison view"}
            size="sm"
            value={value === 100 ? "before" : value === 50 ? "split" : value === 0 ? "after" : null}
            onValueChange={(next) => {
              if (next !== null) change(next === "before" ? 100 : next === "split" ? 50 : 0)
            }}
          >
            <SegmentedControlItem value="before">{beforeLabel}</SegmentedControlItem>
            <SegmentedControlItem value="split">Split</SegmentedControlItem>
            <SegmentedControlItem value="after">{afterLabel}</SegmentedControlItem>
          </SegmentedControl>
        </div>
      )}
    </div>
  )
}
