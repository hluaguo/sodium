"use client"
import { ConnectionBeam } from "@/components/ui/connection-beam"

const sources = [
  { id: "cli", label: "CLI" },
  { id: "webhook", label: "Webhook" },
  { id: "browser", label: "Browser" },
]
const targets = [
  { id: "queue", label: "Queue" },
  { id: "index", label: "Index" },
  { id: "audit", label: "Audit" },
]
const hub = { id: "router", label: "Router" }

export function Example() {
  return <ConnectionBeam sources={sources} hub={hub} targets={targets} />
}
