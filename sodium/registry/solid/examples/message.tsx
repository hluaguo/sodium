import { createSignal } from "solid-js"
import { BranchPicker, Message, MessageAction, MessageCopy } from "@/components/ui/message"

const replies = [
  "The session expires because the refresh check compares against the expiry time itself. I added a one-minute margin so the token renews before it lapses.",
  "Sessions expire because refresh only runs after expiry. Renewing a minute early fixes it, and a regression test now covers the edge.",
]

export function Example() {
  const [version, setVersion] = createSignal(2)
  return (
    <div style={{ display: "grid", gap: "1.5rem", width: "min(100%, 32rem)", "min-width": "0" }}>
      <Message from="user" actions={<MessageCopy text="Why do sessions expire early?" />}>
        Why do sessions expire early?
      </Message>
      <Message
        from="assistant"
        actions={
          <>
            <MessageCopy text={replies[version() - 1]} />
            <MessageAction label="Retry">
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M3.25 8a4.75 4.75 0 1 0 1.4-3.35" />
                <path d="M3.25 3.25v2.5h2.5" />
              </svg>
            </MessageAction>
            <BranchPicker index={version()} count={replies.length} onIndexChange={setVersion} />
          </>
        }
      >
        <p>{replies[version() - 1]}</p>
      </Message>
    </div>
  )
}
