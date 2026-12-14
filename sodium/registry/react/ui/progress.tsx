"use client"
import type { ComponentProps, ReactNode } from "react"
import {
  Progress as ProgressPrimitive,
  ProgressIndicator,
  ProgressLabel,
  ProgressTrack,
  ProgressValue,
} from "@ui-sdk/react/progress"
import "./progress.css"

type ProgressProps = Omit<ComponentProps<typeof ProgressPrimitive>, "children"> & {
  children?: ReactNode
  label?: string
  showValue?: boolean
}

function Progress({ label, showValue, children, ...props }: ProgressProps) {
  return (
    <ProgressPrimitive {...props}>
      {(label || showValue) && (
        <div data-sd-progress-head="">
          {label && <ProgressLabel>{label}</ProgressLabel>}
          {showValue && <ProgressValue />}
        </div>
      )}
      <ProgressTrack>{children ?? <ProgressIndicator />}</ProgressTrack>
    </ProgressPrimitive>
  )
}

export { Progress }
export type { ProgressProps }
