"use client"
import { useLayoutEffect, useState, useRef } from "react"
import { createPendingAction } from "@/lib/sodium-pending-action"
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
  const [confirming, setConfirming] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(false)
  const [runAction] = useState(() => createPendingAction(setPending, (message) => setError(!!message)))
  const root = useRef<HTMLDivElement>(null)
  const previous = useRef(confirming)
  const cancel = () => {
    if (!pending) {
      setConfirming(false)
      setError(false)
    }
  }
  useLayoutEffect(() => {
    if (confirming !== previous.current)
      root.current
        ?.querySelector<HTMLElement>(confirming ? "[data-sd-confirm-cancel]" : "[data-sd-confirm-trigger]")
        ?.focus()
    previous.current = confirming
  }, [confirming])
  const confirm = () =>
    runAction(async () => {
      await props.onConfirm()
      setConfirming(false)
    })
  return (
    <div
      ref={root}
      data-slot="inline-confirm"
      data-confirming={confirming ? "" : undefined}
      data-pending={pending ? "" : undefined}
      onKeyDown={(event) => {
        if (event.key === "Escape" && confirming && !pending) {
          event.preventDefault()
          event.stopPropagation()
          cancel()
        }
      }}
    >
      <div data-sd-confirm-track="">
        <div data-sd-confirm-pair="" inert={!confirming} aria-hidden={confirming ? undefined : "true"}>
          <Button variant={props.danger ? "danger" : "primary"} disabled={props.disabled} onClick={confirm}>
            <span data-show="idle">{props.confirmLabel ?? "Confirm"}</span>
            <span data-show="pending">Confirming…</span>
          </Button>
          <Button data-sd-confirm-cancel="" variant="ghost" disabled={pending} onClick={cancel}>
            {props.cancelLabel ?? "Cancel"}
          </Button>
        </div>
        <Button
          data-sd-confirm-trigger=""
          inert={confirming}
          aria-hidden={confirming ? "true" : undefined}
          variant="ghost"
          disabled={props.disabled}
          onClick={() => setConfirming(true)}
        >
          {props.label}
        </Button>
      </div>
      {error && (
        <span data-sd-confirm-error="" role="alert">
          Could not complete action. Try again.
        </span>
      )}
    </div>
  )
}
