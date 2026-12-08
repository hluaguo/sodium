"use client"
import { Progress } from "./progress"
import { Button } from "./button"
import "./upload-progress-card.css"

export type UploadState = "uploading" | "complete" | "error" | "paused" | "canceled"
export type UploadProgressCardProps = {
  name: string
  size?: string
  progress: number
  status?: UploadState
  onCancel?: () => void
  onRetry?: () => void
}
export function UploadProgressCard(props: UploadProgressCardProps) {
  const status = () => props.status ?? (props.progress >= 100 ? "complete" : "uploading")
  const text = () =>
    ({ uploading: "Uploading", complete: "Uploaded", error: "Upload failed", paused: "Paused", canceled: "Canceled" })[
      status()
    ]
  return (
    <div data-slot="upload-progress-card" data-status={status()}>
      <div data-sd-upload-top="">
        <span data-sd-upload-icon="" aria-hidden="true">
          {status() === "complete" ? "✓" : status() === "error" ? "!" : status() === "canceled" ? "×" : "↑"}
        </span>
        <span data-sd-upload-name="">
          <strong>{props.name}</strong>
          <small>
            {props.size ? props.size + " · " : ""}
            {text()}
          </small>
        </span>
        {(status() === "error" || status() === "canceled") && props.onRetry ? (
          <Button variant="outline" size="sm" aria-label="Retry upload" onClick={() => props.onRetry?.()}>
            Retry
          </Button>
        ) : null}
        {(status() === "uploading" || status() === "paused") && props.onCancel ? (
          <Button variant="ghost" size="icon" aria-label="Cancel upload" onClick={() => props.onCancel?.()}>
            ×
          </Button>
        ) : null}
      </div>
      <Progress
        aria-label={props.name + " upload"}
        value={status() === "complete" ? 100 : Math.min(100, Math.max(0, props.progress))}
        showValue
      />
    </div>
  )
}
