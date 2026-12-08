"use client"
import { useEffect, useRef } from "react"
import type { ChangeDetails } from "@ui-sdk/core"
import type { SegmentedControlValueChangeReason } from "@ui-sdk/core/segmented-control"
import { SegmentedControl, SegmentedControlIndicator, SegmentedControlItem } from "@ui-sdk/react/segmented-control"
import { observeIndicator } from "@/lib/sodium-flip"
import "./effort-selector.css"

export type Effort = "quick" | "balanced" | "deep"
export type EffortSelectorProps = {
  value?: Effort | null
  defaultValue?: Effort
  label?: string
  disabled?: boolean
  onValueChange?: (value: Effort | null, details: ChangeDetails<SegmentedControlValueChangeReason>) => void
}
const levels = [
  { value: "quick", label: "Quick", bars: 1 },
  { value: "balanced", label: "Balanced", bars: 2 },
  { value: "deep", label: "Deep", bars: 3 },
] as const
export function EffortSelector(props: EffortSelectorProps) {
  const indicatorRef = useRef<HTMLSpanElement | null>(null)
  useEffect(() => {
    const el = indicatorRef.current
    return el ? observeIndicator(el) : undefined
  }, [])
  return (
    <SegmentedControl
      aria-label={props.label ?? "Effort"}
      data-sd-effort=""
      value={props.value}
      defaultValue={props.defaultValue ?? "balanced"}
      disabled={props.disabled}
      onValueChange={(value, details) => props.onValueChange?.(value as Effort | null, details)}
    >
      <SegmentedControlIndicator ref={indicatorRef} />
      {levels.map((level) => (
        <SegmentedControlItem key={level.value} value={level.value} aria-label={level.label} title={level.label}>
          <span data-sd-effort-bars="" aria-hidden="true">
            <i data-lit="" />
            <i data-lit={level.bars > 1 ? "" : undefined} />
            <i data-lit={level.bars > 2 ? "" : undefined} />
          </span>
          <span data-sd-effort-label="">{level.label}</span>
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  )
}
