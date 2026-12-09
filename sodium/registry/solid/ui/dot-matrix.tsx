import { For, Show } from "solid-js"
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
  /** The path the light travels while loading. Defaults to "spiral". */
  pattern?: DotMatrixPattern
  /** "success" resolves the grid into a check, "error" into a cross. Defaults to "loading". */
  status?: DotMatrixStatus
  /** `sm` is a 3×3 grid for inline use; `md` and `lg` are 5×5. Defaults to "md". */
  size?: DotMatrixSize
  /** Announced while loading. Defaults to "Loading". */
  label?: string
  /** Announced on success. Defaults to "Done". */
  successLabel?: string
  /** Announced on error. Defaults to "Failed". */
  errorLabel?: string
  /** Hide from assistive technology when visible text beside it already says the status. */
  decorative?: boolean
}

/** A grid of dots that lights up along a path while work runs, then resolves into its result. */
export function DotMatrix(props: DotMatrixProps) {
  const status = () => props.status ?? "loading"
  const cells = () => dotMatrixCells(props.pattern ?? "spiral", dotMatrixGridSize(props.size))
  const text = () =>
    status() === "success"
      ? (props.successLabel ?? "Done")
      : status() === "error"
        ? (props.errorLabel ?? "Failed")
        : (props.label ?? "Loading")
  return (
    <span
      data-slot="dot-matrix"
      data-pattern={props.pattern ?? "spiral"}
      data-status={status()}
      data-size={props.size ?? "md"}
      role={props.decorative ? undefined : "status"}
      aria-hidden={props.decorative ? "true" : undefined}
    >
      <Show when={!props.decorative}>
        <span data-sd-dot-matrix-readable="">{text()}</span>
      </Show>
      <span data-sd-dot-matrix-grid="" aria-hidden="true">
        <For each={cells()} keyed={false}>
          {(cell) => (
            <span
              data-sd-dot=""
              data-still={cell().phase === null ? "" : undefined}
              data-success={cell().success ? "" : undefined}
              data-error={cell().error ? "" : undefined}
              style={{ "--_phase": String(cell().phase ?? 0) }}
            />
          )}
        </For>
      </span>
    </span>
  )
}
