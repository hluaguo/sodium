"use client"
import type { CSSProperties } from "react"
import { CursorSpotlight } from "@/components/ui/cursor-spotlight"

const tiles = [
  {
    id: "requests",
    title: "Requests",
    value: "12,840",
    caption: "Last 24 hours",
    detail: "12,840 requests were served across all endpoints in the last 24 hours.",
  },
  {
    id: "latency",
    title: "Latency",
    value: "142 ms",
    caption: "Median",
    detail: "Median response time across the last 24 hours was 142 milliseconds.",
  },
  {
    id: "uptime",
    title: "Availability",
    value: "99.9%",
    caption: "Last 30 days",
    detail: "Service availability remained above 99.9% over the last 30 days.",
  },
  {
    id: "workers",
    title: "Workers",
    value: "08",
    caption: "Active now",
    detail: "Eight workers are online and accepting new tasks.",
  },
]
export function Example() {
  return (
    <div style={{ width: "min(100%, 36rem)", "--sd-cursor-spotlight-strength": 0.18 } as CSSProperties}>
      <CursorSpotlight title="Service metrics" tiles={tiles} defaultValue="requests" />
    </div>
  )
}
