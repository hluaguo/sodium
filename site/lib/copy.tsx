import { createSignal, onSettled } from "solid-js"
import type { JSX } from "@solidjs/web"
import { Button, type ButtonSize, type ButtonVariant } from "@/components/ui/button"
import { copyText } from "./clipboard"

function CopyButton(props: {
  text: () => string
  onCopied?: () => void
  onFailure?: () => void
  failureLabel?: string
  label?: string
  ariaLabel?: string
  disabled?: boolean
  variant?: ButtonVariant
  size?: ButtonSize
  icon?: JSX.Element
  class?: string
}) {
  const [status, setStatus] = createSignal<"idle" | "copied" | "failed">("idle")
  let timer: ReturnType<typeof setTimeout> | undefined
  let attempt = 0
  onSettled(() => () => {
    attempt++
    clearTimeout(timer)
  })
  const settle = (next: "copied" | "failed") => {
    setStatus(next)
    clearTimeout(timer)
    timer = setTimeout(() => setStatus("idle"), next === "failed" ? 2400 : 1600)
  }
  const name = () => props.label ?? props.ariaLabel ?? "Copy"
  const spoken = () =>
    status() === "copied" ? "Copied" : status() === "failed" ? (props.failureLabel ?? "Couldn't copy") : name()

  return (
    <>
      <Button
        class={props.class}
        disabled={props.disabled}
        variant={props.variant ?? "ghost"}
        size={props.size ?? "sm"}
        data-copy-status={status() === "idle" ? undefined : status()}
        aria-label={props.label ? undefined : spoken()}
        title={props.label ? undefined : spoken()}
        onClick={() => {
          const run = ++attempt
          void copyText(props.text()).then((ok) => {
            if (run !== attempt) return
            if (ok) {
              settle("copied")
              props.onCopied?.()
            } else {
              settle("failed")
              props.onFailure?.()
            }
          })
        }}
      >
        {status() === "copied" ? <CheckIcon /> : status() === "failed" ? <AlertIcon /> : (props.icon ?? <CopyIcon />)}
        {props.label ? <span>{spoken()}</span> : null}
      </Button>
      <span class="sr-only" role="status">
        {status() === "idle" ? "" : spoken()}
      </span>
    </>
  )
}

function AlertIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      aria-hidden="true"
    >
      <circle cx="8" cy="8" r="6" />
      <path d="M8 5v3.5M8 11h.01" />
    </svg>
  )
}

function CopyIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
      <path d="M10.5 5.5v-2A1.5 1.5 0 0 0 9 2H4a1.5 1.5 0 0 0-1.5 1.5V9A1.5 1.5 0 0 0 4 10.5h1.5" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="m3.5 8.5 3 3 6-7" />
    </svg>
  )
}

function SparkIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M8 1.75 9.4 6.6l4.85 1.4-4.85 1.4L8 14.25 6.6 9.4 1.75 8 6.6 6.6 8 1.75Z" />
    </svg>
  )
}

export { CheckIcon, CopyButton, CopyIcon, SparkIcon }
