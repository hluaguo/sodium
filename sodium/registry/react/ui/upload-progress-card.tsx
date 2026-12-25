"use client"
import { useId, useRef, useState } from "react"
import { Progress } from "./progress"
import { StatusGlyph } from "./status-glyph"
import { Button } from "./button"
import { FileInput, FileInputDropzone, FileInputTrigger, formatFileSize } from "./file-input"
import { flipKeyed } from "@/lib/sodium-flip"
import {
  focusNextUpload,
  uploadDetail,
  uploadGlyph,
  uploadLabel,
  uploadPercent,
  uploadRejection,
  uploadState,
  uploadSummary,
  type UploadFile,
  type UploadState,
} from "@/lib/sodium-upload-progress-card"
import "./upload-progress-card.css"

export type { UploadFile, UploadState } from "@/lib/sodium-upload-progress-card"

type UploadRowProps = {
  name: string
  detail?: string
  error?: string
  progress: number
  status: UploadState
  subject: string
  onCancel?: () => void
  onRetry?: () => void
  onRemove?: (button: HTMLElement) => void
}

const CloseIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
    <path d="m4 4 8 8M4 12l8-8" />
  </svg>
)

function UploadRow(props: UploadRowProps) {
  const active = props.status === "uploading" || props.status === "paused"
  const stopped = props.status === "error" || props.status === "canceled"
  return (
    <>
      <div data-sd-upload-top="">
        <StatusGlyph status={uploadGlyph[props.status]} />
        <span data-sd-upload-name="">
          <strong title={props.name}>{props.name}</strong>
          <small>
            {props.detail && <span data-sd-upload-detail="">{props.detail} · </span>}
            <span data-sd-upload-state="" role="status">
              {props.status === "error" ? (props.error ?? uploadLabel.error) : uploadLabel[props.status]}
            </span>
          </small>
        </span>
        {active && (
          <span data-sd-upload-percent="" aria-hidden="true">
            {Math.round(props.progress)}%
          </span>
        )}
        {stopped && props.onRetry && (
          <Button variant="outline" size="sm" aria-label={`Retry ${props.subject}`} onClick={() => props.onRetry?.()}>
            Retry
          </Button>
        )}
        {active && props.onCancel && (
          <Button variant="ghost" size="icon" aria-label={`Cancel ${props.subject}`} onClick={() => props.onCancel?.()}>
            <CloseIcon />
          </Button>
        )}
        {!active && props.onRemove && (
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Remove ${props.subject}`}
            onClick={(event) => props.onRemove?.(event.currentTarget)}
          >
            <CloseIcon />
          </Button>
        )}
      </div>
      <Progress aria-label={props.name + " upload"} value={props.progress} />
    </>
  )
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
  return (
    <div data-slot="upload-progress-card" data-status={uploadState(props)}>
      <UploadRow
        name={props.name}
        detail={props.size}
        progress={uploadPercent(props)}
        status={uploadState(props)}
        subject="upload"
        onCancel={props.onCancel}
        onRetry={props.onRetry}
      />
    </div>
  )
}

export type UploadQueueProps = {
  files: readonly UploadFile[]
  label?: string
  accept?: string | readonly string[]
  maxSize?: number
  disabled?: boolean
  onAdd?: (files: File[]) => void
  onCancel?: (id: string) => void
  onRetry?: (id: string) => void
  onRemove?: (id: string) => void
}

export function UploadQueue(props: UploadQueueProps) {
  const titleId = useId()
  const [rejected, setRejected] = useState<string[]>([])
  const list = useRef<HTMLUListElement>(null)
  const limit = props.maxSize === undefined ? undefined : formatFileSize(props.maxSize)
  const remove = (id: string, button: HTMLElement) => {
    focusNextUpload(button)
    flipKeyed(list.current, '[data-slot="upload-queue-item"]', "data-id", () => {
      props.onRemove?.(id)
      return true
    })
  }
  return (
    <section data-slot="upload-queue" aria-labelledby={titleId} data-empty={props.files.length ? undefined : ""}>
      <header data-sd-upload-head="">
        <h2 id={titleId}>{props.label ?? "Uploads"}</h2>
        {props.files.length > 0 && <span data-sd-upload-summary="">{uploadSummary(props.files)}</span>}
      </header>
      {props.onAdd && (
        <FileInput
          multiple
          value={[]}
          accept={props.accept}
          maxSize={props.maxSize}
          disabled={props.disabled}
          onValueChange={(_, details) => {
            setRejected([])
            if (!details.added.length) return
            details.cancel()
            props.onAdd?.([...details.added])
          }}
          onReject={(files) =>
            setRejected(files.map(({ file, reasons }) => uploadRejection(file.name, reasons, limit)))
          }
        >
          <FileInputDropzone>
            <span data-sd-upload-hint="">Drop files here{limit && <> · up to {limit} each</>}</span>
            <FileInputTrigger>Browse files</FileInputTrigger>
          </FileInputDropzone>
        </FileInput>
      )}
      <div data-sd-upload-rejected="" role="alert">
        {rejected.map((message) => (
          <p key={message}>{message}</p>
        ))}
      </div>
      <ul ref={list} data-sd-upload-list="" aria-labelledby={titleId}>
        {props.files.map((file) => (
          <li key={file.id} data-slot="upload-queue-item" data-id={file.id} data-status={uploadState(file)}>
            <UploadRow
              name={file.name}
              detail={uploadDetail(file, formatFileSize)}
              error={file.error}
              progress={uploadPercent(file)}
              status={uploadState(file)}
              subject={file.name}
              onCancel={props.onCancel && (() => props.onCancel?.(file.id))}
              onRetry={props.onRetry && (() => props.onRetry?.(file.id))}
              onRemove={props.onRemove && ((button) => remove(file.id, button))}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}
