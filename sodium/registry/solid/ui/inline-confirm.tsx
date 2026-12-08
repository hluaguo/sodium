import { createEffect, createSignal, Show } from "solid-js"
import { Button } from "./button"
import "./inline-confirm.css"

export type InlineConfirmProps = {
  label: string
  confirmLabel?: string
  cancelLabel?: string
  onConfirm: () => void | Promise<void>
  disabled?: boolean
  danger?: boolean
}

export function InlineConfirm(props: InlineConfirmProps) {
  const [confirming, setConfirming] = createSignal(false)
  const [pending, setPending] = createSignal(false)
  const [error, setError] = createSignal(false)
  let root!: HTMLDivElement
  const cancel = () => {
    if (!pending()) {
      setConfirming(false)
      setError(false)
    }
  }
  createEffect(
    () => confirming(),
    (active, previous) => {
      if (previous !== undefined && active !== previous)
        root.querySelector<HTMLElement>(active ? "[data-sd-confirm-cancel]" : "[data-sd-confirm-trigger]")?.focus()
    },
  )
  const confirm = async () => {
    if (pending()) return
    setPending(true)
    setError(false)
    try {
      await props.onConfirm()
      setConfirming(false)
    } catch {
      setError(true)
    } finally {
      setPending(false)
    }
  }
  return (
    <div
      ref={root}
      data-slot="inline-confirm"
      data-confirming={confirming() ? "" : undefined}
      data-pending={pending() ? "" : undefined}
      onKeyDown={(event) => {
        if (event.key === "Escape" && confirming() && !pending()) {
          event.preventDefault()
          event.stopPropagation()
          cancel()
        }
      }}
    >
      <div data-sd-confirm-track="">
        <div data-sd-confirm-pair="" inert={!confirming()} aria-hidden={confirming() ? undefined : "true"}>
          <Button variant={props.danger ? "danger" : "primary"} disabled={props.disabled} onClick={confirm}>
            <span data-show="idle">{props.confirmLabel ?? "Confirm"}</span>
            <span data-show="pending">Confirming…</span>
          </Button>
          <Button data-sd-confirm-cancel="" variant="outline" disabled={pending()} onClick={cancel}>
            {props.cancelLabel ?? "Cancel"}
          </Button>
        </div>
        <Button
          data-sd-confirm-trigger=""
          inert={confirming()}
          aria-hidden={confirming() ? "true" : undefined}
          variant="outline"
          disabled={props.disabled}
          onClick={() => setConfirming(true)}
        >
          {props.label}
        </Button>
      </div>
      <Show when={error()}>
        <span data-sd-confirm-error="" role="alert">
          Could not complete action. Try again.
        </span>
      </Show>
    </div>
  )
}
