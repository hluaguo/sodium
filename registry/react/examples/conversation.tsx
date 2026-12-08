import { useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Conversation } from "@/components/ui/conversation"
import { Message } from "@/components/ui/message"

const seed = [
  { from: "user" as const, text: "Users are getting signed out in the middle of checkout." },
  {
    from: "assistant" as const,
    text: "I'll look at the session code. Is it every user, or only ones who stay on the page for a while?",
  },
  { from: "user" as const, text: "Mostly people who take their time." },
  { from: "user" as const, text: "Can you find why sessions expire early?" },
  {
    from: "assistant" as const,
    text: "Refresh only runs after the expiry time passes, so a request that lands in the last second fails.",
  },
  { from: "user" as const, text: "What would you change?" },
  {
    from: "assistant" as const,
    text: "Renew a minute early, and add a regression test that advances the clock to 29 minutes.",
  },
  { from: "user" as const, text: "Do it, and keep the TTL readable." },
]
const reply =
  "Done. The TTL now reads 30 * MINUTE, refresh renews with a one-minute margin, and the new test passes alongside the existing twelve."

export function Example() {
  const [messages, setMessages] = useState(seed)
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined)
  useEffect(() => () => clearInterval(timer.current), [])
  const stream = () => {
    clearInterval(timer.current)
    const words = reply.split(" ")
    let count = 0
    setMessages((list) => [...list, { from: "assistant" as const, text: "" }])
    timer.current = setInterval(() => {
      count++
      setMessages((list) => [
        ...list.slice(0, -1),
        { from: "assistant" as const, text: words.slice(0, count).join(" ") },
      ])
      if (count >= words.length) clearInterval(timer.current)
    }, 80)
  }
  return (
    <div style={{ display: "grid", gap: "0.75rem", width: "min(100%, 30rem)", minWidth: 0 }}>
      <div style={{ height: "18rem", border: "1px solid var(--sd-border)", borderRadius: "var(--sd-radius-lg)" }}>
        <Conversation>
          {messages.map((message, index) => (
            <Message key={index} from={message.from}>
              {message.text}
            </Message>
          ))}
        </Conversation>
      </div>
      <Button variant="outline" size="sm" onClick={stream}>
        Stream a reply
      </Button>
    </div>
  )
}
