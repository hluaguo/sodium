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
  label?: string
  showValue?: boolean
}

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
