"use client"
import type { CSSProperties } from "react"
import { Progress } from "@ui-sdk/react/progress"
import "./progress-ring.css"

export type ProgressRingProps = {
  value?: number
  indeterminate?: boolean
  tone?: "neutral" | "success" | "warning" | "danger"
  size?: "sm" | "md" | "lg"
  label?: string
}

export function ProgressRing(props: ProgressRingProps) {
  const value = Math.min(100, Math.max(0, Number.isFinite(props.value) ? props.value! : 0))
  return (
    <div data-slot="progress-ring" data-tone={props.tone ?? "neutral"} data-size={props.size ?? "md"}>
      <Progress value={props.indeterminate ? null : value} aria-label={props.label ?? "Progress"}>
        <svg viewBox="0 0 100 100" fill="none" aria-hidden="true">
          <circle data-sd-ring-track="" cx="50" cy="50" r="46" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          <g data-sd-ring-half="right">
            <path
              d="M50 96 A46 46 0 0 1 50 4"
              style={{ "--sd-ring-angle": `${Math.min(value, 50) * 3.6}deg` } as CSSProperties}
            />
          </g>
          <g data-sd-ring-half="left">
            <path
              d="M50 4 A46 46 0 0 1 50 96"
              style={{ "--sd-ring-angle": `${Math.max(value - 50, 0) * 3.6}deg` } as CSSProperties}
            />
          </g>
          <path data-sd-ring-spinner="" d="M50 4 A46 46 0 0 1 96 50" />
        </svg>
        <span aria-hidden="true" data-sd-ring-value="">
          {props.indeterminate ? "…" : `${Math.round(value)}%`}
        </span>
      </Progress>
    </div>
  )
}
