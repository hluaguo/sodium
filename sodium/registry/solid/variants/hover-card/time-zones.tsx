import { createSignal } from "solid-js"
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card"

const start = "2027-01-18T18:00:00Z"

function formatStart(timeZone: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(start))
}

export function Example() {
  const [open, setOpen] = createSignal(false)
  return (
    <HoverCard open={open()} onOpenChange={setOpen}>
      <HoverCardTrigger
        render={(attrs) => <button type="button" {...attrs} />}
        aria-expanded={open() ? "true" : "false"}
        onClick={() => setOpen(true)}
      >
        Review at <time datetime={start}>18:00 UTC</time>
      </HoverCardTrigger>
      <HoverCardContent>
        <dl style={{ margin: 0, display: "grid", "grid-template-columns": "auto 1fr", gap: "0.5rem 1rem" }}>
          <dt>London</dt>
          <dd style={{ margin: 0 }}>
            <time datetime={start}>{formatStart("Europe/London")}</time>
          </dd>
          <dt>Tokyo</dt>
          <dd style={{ margin: 0 }}>
            <time datetime={start}>{formatStart("Asia/Tokyo")}</time>
          </dd>
        </dl>
      </HoverCardContent>
    </HoverCard>
  )
}
