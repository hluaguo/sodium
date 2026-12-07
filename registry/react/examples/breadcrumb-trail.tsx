"use client"
import { useState } from "react"
import { BreadcrumbTrail } from "@/components/ui/breadcrumb-trail"

const path = ["Workspace", "Design System", "Primitives", "Motion", "Tokens"].map(label => ({ value: label, label }))

export function Example() {
  const [active, setActive] = useState(path.length)
  return (
    <div style={{ display: "grid", gap: "0.75rem", justifyItems: "center", maxWidth: "100%" }}>
      <BreadcrumbTrail segments={path.slice(0, active)} onSelect={value => setActive(path.findIndex(item => item.value === value) + 1)} />
      <span aria-live="polite" style={{ fontSize: "var(--sd-text-sm)", color: "var(--sd-muted-fg)" }}>Active path: {path.slice(0, active).map(item => item.label).join(" / ")}</span>
    </div>
  )
}
