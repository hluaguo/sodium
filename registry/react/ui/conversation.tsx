"use client"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { stickToBottom } from "@/lib/sodium-stick-to-bottom"
import { Button } from "./button"
import "./conversation.css"

export type ConversationProps = {
  /** Accessible name of the log. Defaults to "Conversation". */
  label?: string
  children?: ReactNode
}

/**
 * A scrolling log that follows new messages while you're at the bottom and
 * never moves under you once you scroll up. A pill brings you back.
 */
export function Conversation(props: ConversationProps) {
  const [pinned, setPinned] = useState(true)
  const viewport = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const follow = useRef<ReturnType<typeof stickToBottom> | undefined>(undefined)
  useEffect(() => {
    follow.current = stickToBottom(viewport.current!, content.current!, setPinned)
    return () => follow.current?.destroy()
  }, [])
  return (
    <div data-slot="conversation" data-pinned={pinned ? "" : undefined}>
      <div
        data-sd-conversation-viewport=""
        ref={viewport}
        role="log"
        aria-label={props.label ?? "Conversation"}
        tabIndex={0}
      >
        <div data-sd-conversation-content="" ref={content}>
          {props.children}
        </div>
      </div>
      <Button
        variant="outline"
        size="sm"
        data-sd-conversation-jump=""
        inert={pinned}
        aria-label="Jump to latest"
        onClick={() => follow.current?.scrollToBottom()}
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
          <path d="M8 3.5v9M3.75 8.25 8 12.5l4.25-4.25" />
        </svg>
        <span>Latest</span>
      </Button>
    </div>
  )
}
