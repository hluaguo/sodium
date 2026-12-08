import { createSignal } from "solid-js"
import type { JSX } from "@solidjs/web"
import { Button, type ButtonSize, type ButtonVariant } from "@/components/ui/button"

/** A button that copies text and says so for a moment. */
function CopyButton(props: {
  text: () => string
  label?: string
  variant?: ButtonVariant
  size?: ButtonSize
  icon?: JSX.Element
  class?: string
}) {
  const [copied, setCopied] = createSignal(false)
  let timer: ReturnType<typeof setTimeout> | undefined

  return (
    <Button
      class={props.class}
      variant={props.variant ?? "ghost"}
      size={props.size ?? "sm"}
      aria-label={props.label ? undefined : "Copy"}
      onClick={async () => {
        await navigator.clipboard.writeText(props.text())
        setCopied(true)
        clearTimeout(timer)
        timer = setTimeout(() => setCopied(false), 1600)
      }}
    >
      {copied() ? <CheckIcon /> : (props.icon ?? <CopyIcon />)}
      {props.label ? <span>{copied() ? "Copied" : props.label}</span> : null}
    </Button>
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
