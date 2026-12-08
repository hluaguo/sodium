"use client"
import type { ComponentProps } from "react"
import {
  Progress as ProgressPrimitive,
  ProgressIndicator,
  ProgressLabel,
  ProgressTrack,
  ProgressValue,
} from "@ui-sdk/react/progress"
import "./progress.css"

type ProgressProps = ComponentProps<typeof ProgressPrimitive> & {
  /** Visible label. Also names the bar for screen readers and agents. */
  label?: string
  /** Show the value, like "40%". */
  showValue?: boolean
}

/** A bar for a task's progress. `value={null}` shows it as under way with no known end. */
function Progress({ label, showValue, children: _, ...props }: ProgressProps) {
  return (
    <ProgressPrimitive {...props}>
      {(label || showValue) && (
        <div data-sd-progress-head="">
          {label && <ProgressLabel>{label}</ProgressLabel>}
          {showValue && <ProgressValue />}
        </div>
      )}
      <ProgressTrack>
        <ProgressIndicator />
      </ProgressTrack>
    </ProgressPrimitive>
  )
}

export { Progress }
export type { ProgressProps }
