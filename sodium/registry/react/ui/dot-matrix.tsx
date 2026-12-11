"use client"
import type { CSSProperties } from "react"
import {
  dotMatrixCells,
  dotMatrixGridSize,
  type DotMatrixPattern,
  type DotMatrixSize,
  type DotMatrixStatus,
} from "@/lib/sodium-dot-matrix"
import "./dot-matrix.css"

export type { DotMatrixPattern, DotMatrixSize, DotMatrixStatus }

export type DotMatrixProps = {
  pattern?: DotMatrixPattern
  status?: DotMatrixStatus
  size?: DotMatrixSize
  label?: string
  successLabel?: string
  errorLabel?: string
  decorative?: boolean
}

export function DotMatrix(props: DotMatrixProps) {
  const status = props.status ?? "loading"
  const cells = dotMatrixCells(props.pattern ?? "spiral", dotMatrixGridSize(props.size))
  const text =
    status === "success"
      ? (props.successLabel ?? "Done")
      : status === "error"
        ? (props.errorLabel ?? "Failed")
        : (props.label ?? "Loading")
  return (
    <span
      data-slot="dot-matrix"
      data-pattern={props.pattern ?? "spiral"}
      data-status={status}
      data-size={props.size ?? "md"}
      role={props.decorative ? undefined : "status"}
      aria-hidden={props.decorative ? "true" : undefined}
    >
      {props.decorative ? null : <span data-sd-dot-matrix-readable="">{text}</span>}
      <span data-sd-dot-matrix-grid="" aria-hidden="true">
        {cells.map((cell, index) => (
          <span
            key={index}
            data-sd-dot=""
            data-still={cell.phase === null ? "" : undefined}
            data-success={cell.success ? "" : undefined}
            data-error={cell.error ? "" : undefined}
            style={{ "--_phase": String(cell.phase ?? 0) } as CSSProperties}
          />
        ))}
      </span>
    </span>
  )
}
