"use client"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { AnimatedNumber } from "./animated-number"
import { Button } from "./button"
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip"
import "./message.css"

export type MessageProps = {
  /** Who said it: a person's message sits in a bubble, the agent's reads as plain text. */
  from: "user" | "assistant"
  /** Message actions, shown under the message on hover or focus. */
  actions?: ReactNode
  children?: ReactNode
}

/** One turn in a conversation. Its actions stay out of the way until someone reaches for them. */
export function Message(props: MessageProps) {
  return (
    <div data-slot="message" data-from={props.from}>
      <div data-sd-message-body="">{props.children}</div>
      {props.actions ? <div data-sd-message-actions="">{props.actions}</div> : null}
    </div>
  )
}

export type MessageActionProps = { label: string; onClick?: () => void; children?: ReactNode }

/** An icon button with a tooltip, for the row under a message. */
export function MessageAction(props: MessageActionProps) {
  return (
    <Tooltip>
      <TooltipTrigger size="icon" aria-label={props.label} onClick={() => props.onClick?.()}>
        {props.children}
      </TooltipTrigger>
      <TooltipContent>{props.label}</TooltipContent>
    </Tooltip>
  )
}

/** Copies `text`; the icon turns into a check for a moment to confirm. */
export function MessageCopy(props: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const copy = async () => {
    try {
      await navigator.clipboard?.writeText(props.text)
    } catch {
      /* the check still confirms the press */
    }
    setCopied(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopied(false), 1600)
  }
  return (
    <Tooltip>
      <TooltipTrigger
        size="icon"
        data-sd-copy=""
        data-copied={copied ? "" : undefined}
        aria-label={copied ? "Copied" : (props.label ?? "Copy")}
        onClick={copy}
      >
        <svg
          data-sd-copy-icon=""
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="5.5" y="5.5" width="7" height="7" rx="1.5" />
          <path d="M10.5 3.5h-5a2 2 0 0 0-2 2v5" />
        </svg>
        <svg
          data-sd-copied-icon=""
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m3.75 8.25 2.75 2.75 5.75-6" pathLength="1" />
        </svg>
      </TooltipTrigger>
      <TooltipContent>{copied ? "Copied" : (props.label ?? "Copy")}</TooltipContent>
    </Tooltip>
  )
}

export type BranchPickerProps = {
  /** The version shown, from 1. */
  index: number
  count: number
  onIndexChange?: (index: number) => void
}

/** Steps between regenerated versions of a reply: ‹ 2 / 3 ›, with the number rolling. */
export function BranchPicker(props: BranchPickerProps) {
  const go = (index: number) => props.onIndexChange?.(Math.min(Math.max(index, 1), props.count))
  if (props.count <= 1) return null
  return (
    <div data-slot="branch-picker" role="group" aria-label="Response versions">
      <Button
        variant="ghost"
        size="icon"
        aria-label="Previous version"
        disabled={props.index <= 1}
        onClick={() => go(props.index - 1)}
      >
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m9.5 4.5-3.5 3.5 3.5 3.5" />
        </svg>
      </Button>
      <span data-sd-branch-readable="">
        Version {props.index} of {props.count}
      </span>
      <span data-sd-branch-count="" aria-hidden="true">
        <AnimatedNumber value={props.index} />
        <span>/</span>
        <span>{props.count}</span>
      </span>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Next version"
        disabled={props.index >= props.count}
        onClick={() => go(props.index + 1)}
      >
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m6.5 4.5 3.5 3.5-3.5 3.5" />
        </svg>
      </Button>
    </div>
  )
}
