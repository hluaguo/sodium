"use client"
import { useEffect, useRef, type CSSProperties } from "react"
import { Progress, ProgressLabel, ProgressValue } from "@ui-sdk/react/progress"
import { observeMotion } from "@/lib/sodium-ambient-motion"
import "./textured-progress.css"

export type TexturedProgressProps = {
  /** Task completion percentage, clamped to 0–100. */
  value: number
  /** Visible and accessible task name. */
  label: string
  preset?: "bands" | "grain" | "liquid"
  /** Enable idle leading-edge motion while the task is in progress. Defaults to true. */
  animated?: boolean
  style?: CSSProperties & { [key: `--${string}`]: string | number | undefined }
}

const bands = [0, 1, 2, 3, 4, 5, 6, 7]

/** A determinate progress reading with a translating, monochrome texture. */
export function TexturedProgress(props: TexturedProgressProps) {
  const value = Number.isFinite(props.value) ? Math.min(100, Math.max(0, props.value)) : 0
  const preset = props.preset ?? "bands"
  const animated = props.animated !== false && value > 0 && value < 100
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => (root.current ? observeMotion(root.current) : undefined), [])

  return (
    <div
      ref={root}
      data-slot="textured-progress"
      data-preset={preset}
      data-animated={animated ? "" : undefined}
      data-offscreen=""
      style={props.style}
    >
      <Progress value={value}>
        <div data-slot="textured-progress-head">
          <ProgressLabel>{props.label}</ProgressLabel>
          <ProgressValue />
        </div>
        <div data-slot="textured-progress-track" aria-hidden="true">
          {preset === "bands" ? (
            bands.map((band) => <span key={band} data-sd-textured-progress-layer="band" data-band={band} />)
          ) : (
            <>
              {preset === "liquid" && <span data-sd-textured-progress-layer="liquid-back" />}
              <span data-sd-textured-progress-layer={preset}>
                {preset === "grain" && <span data-sd-textured-progress-head-motion="grain" />}
              </span>
            </>
          )}
        </div>
      </Progress>
    </div>
  )
}
