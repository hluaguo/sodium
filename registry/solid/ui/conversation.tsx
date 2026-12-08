import { createSignal, onSettled } from "solid-js"
import type { JSX } from "@solidjs/web"
import { stickToBottom } from "@/lib/sodium-stick-to-bottom"
import { Button } from "./button"
import "./conversation.css"

export type ConversationProps = {
  /** Accessible name of the log. Defaults to "Conversation". */
  label?: string
  children?: JSX.Element
}

/**
 * A scrolling log that follows new messages while you're at the bottom and
 * never moves under you once you scroll up. A pill brings you back.
 */
export function Conversation(props: ConversationProps) {
  const [pinned, setPinned] = createSignal(true)
  let viewport!: HTMLDivElement
  let content!: HTMLDivElement
  let follow: ReturnType<typeof stickToBottom> | undefined
  onSettled(() => {
    follow = stickToBottom(viewport, content, setPinned)
    return () => follow?.destroy()
  })
  return (
    <div data-slot="conversation" data-pinned={pinned() ? "" : undefined}>
      <div
        data-sd-conversation-viewport=""
        ref={viewport}
        role="log"
        aria-label={props.label ?? "Conversation"}
        tabindex="0"
      >
        <div data-sd-conversation-content="" ref={content}>
          {props.children}
        </div>
      </div>
      <Button
        variant="outline"
        size="sm"
        data-sd-conversation-jump=""
        inert={pinned()}
        aria-label="Jump to latest"
        onClick={() => follow?.scrollToBottom()}
      >
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M8 3.5v9M3.75 8.25 8 12.5l4.25-4.25" />
        </svg>
        <span>Latest</span>
      </Button>
    </div>
  )
}
