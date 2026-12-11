import { createSignal } from "solid-js"
import { BranchPicker, Message, MessageAction, MessageCopy } from "@/components/ui/message"

const initialReplies = [
  "The session expires because the refresh check compares against the expiry time itself. I added a one-minute margin so the token renews before it lapses.",
  "Sessions expire because refresh only runs after expiry. Renewing a minute early fixes it, and a regression test now covers the edge.",
]

const regeneratedReplies = [
  "The refresh timer needs to renew the session before the expiry boundary, not at it. A 60-second buffer keeps requests authenticated; the new test checks that refresh happens in time.",
  "Refreshing at the deadline leaves a window where a request can use an expired session. Refreshing one minute earlier closes that window, and the test now exercises the boundary.",
  "I would schedule renewal while the current session is still valid, using a one-minute safety margin. That avoids the lapse between expiry and refresh.",
]

export function Example() {
  const [version, setVersion] = createSignal(2)
  const [replies, setReplies] = createSignal(initialReplies)
  const retry = () => {
    const next = [
      ...replies(),
      regeneratedReplies[(replies().length - initialReplies.length) % regeneratedReplies.length],
    ]
    setReplies(next)
    setVersion(next.length)
  }
  return (
    <div style={{ display: "grid", gap: "1.5rem", width: "min(100%, 32rem)", "min-width": "0" }}>
      <Message from="user" actions={<MessageCopy text="Why do sessions expire early?" />}>
        Why do sessions expire early?
      </Message>
      <Message
        from="assistant"
        actions={
          <>
            <MessageCopy text={replies()[version() - 1]} />
            <MessageAction label="Retry" onClick={retry}>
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
            <BranchPicker index={version()} count={replies().length} onIndexChange={setVersion} />
          </>
        }
      >
        <p>{replies()[version() - 1]}</p>
      </Message>
    </div>
  )
}
