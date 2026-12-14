"use client"
import { type ReactNode } from "react"
import { AnimatedNumber } from "./animated-number"
import { Button } from "./button"
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip"
import { CopyButton } from "./copy-button"
import "./message.css"

export type MessageProps = {
  from: "user" | "assistant"
  actions?: ReactNode
  children?: ReactNode
}

export function Message(props: MessageProps) {
  return (
    <div data-slot="message" data-from={props.from}>
      <div data-sd-message-body="">{props.children}</div>
      {props.actions ? <div data-sd-message-actions="">{props.actions}</div> : null}
    </div>
  )
}

export type MessageActionProps = { label: string; onClick?: () => void; children?: ReactNode }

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

export function MessageCopy(props: { text: string; label?: string }) {
  return <CopyButton text={props.text} label={props.label} variant="ghost" size="icon" />
}

export type BranchPickerProps = {
  index: number
  count: number
  onIndexChange?: (index: number) => void
}

export function BranchPicker(props: BranchPickerProps) {
  const go = (index: number) => props.onIndexChange?.(Math.min(Math.max(index, 1), props.count))
  if (props.count <= 1) return null
  return (
    <div data-slot="branch-picker" role="group" aria-label="Response versions">
      <Button
        variant="ghost"
        size="icon"
        aria-label="Previous version"
        focusableWhenDisabled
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
        focusableWhenDisabled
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
