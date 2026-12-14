"use client"
import { Progress } from "./progress"
import { StatusGlyph, type GlyphStatus } from "./status-glyph"
import { Button } from "./button"
import "./upload-progress-card.css"

export type UploadState = "uploading" | "complete" | "error" | "paused" | "canceled"
const glyph: Record<UploadState, GlyphStatus> = {
  uploading: "running",
  complete: "complete",
  error: "error",
  paused: "waiting",
  canceled: "skipped",
}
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
        <StatusGlyph status={glyph[status()]} />
        <span data-sd-upload-name="">
          <strong>{props.name}</strong>
          <small role="status">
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
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="m4 4 8 8M4 12l8-8" />
            </svg>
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
