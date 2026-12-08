"use client"
import { useState } from "react"
import { HoverCard, HoverCardTrigger, HoverCardContent } from "@/components/ui/hover-card"

export function Example() {
  const [open, setOpen] = useState(false)
  return (
    <span style={{ fontSize: "var(--sd-text-md)" }}>
      Release notes by{" "}
      <HoverCard open={open} onOpenChange={setOpen}>
        <HoverCardTrigger
          href="#release-author"
          onClick={(event) => {
            event.preventDefault()
            setOpen(true)
          }}
        >
          Alex Morgan
        </HoverCardTrigger>
        <HoverCardContent align="center">
          <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
            <div
              aria-hidden="true"
              style={{
                display: "grid",
                placeItems: "center",
                width: "2.5rem",
                height: "2.5rem",
                borderRadius: "var(--sd-radius)",
                background: "var(--sd-muted)",
                fontWeight: "600",
              }}
            >
              AM
            </div>
            <div style={{ display: "grid", gap: "0.25rem" }}>
              <strong>Alex Morgan</strong>
              <span style={{ color: "var(--sd-muted-fg)" }}>Design engineer</span>
            </div>
          </div>
          <p style={{ margin: "0.75rem 0 0" }}>Maintains the component registry and writes release notes.</p>
          <p style={{ margin: "0.75rem 0 0", fontSize: "var(--sd-text-xs)", color: "var(--sd-muted-fg)" }}>
            12 releases · Joined 2024
          </p>
        </HoverCardContent>
      </HoverCard>
    </span>
  )
}
