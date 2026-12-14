"use client"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { createToaster, Toaster } from "@/components/ui/toast"

const projects = ["Color studies", "Type specimens", "Print archive"]

export function Example() {
  const [toaster] = useState(() => createToaster())
  const [archived, setArchived] = useState<string[]>([])
  const visible = projects.filter((name) => !archived.includes(name))
  function archive(name: string) {
    setArchived((current) => [...current, name])
    toaster(name + " archived", {
      action: { label: "Undo", onAction: () => setArchived((current) => current.filter((item) => item !== name)) },
    })
  }
  function reset() {
    toaster.dismiss()
    setArchived([])
  }
  return (
    <div style={{ width: "min(100%,20rem)", display: "grid", gap: "0.75rem" }}>
      {visible.map((name) => (
        <div
          key={name}
          style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem" }}
        >
          <span>{name}</span>
          <Button size="sm" variant="ghost" aria-label={"Archive " + name} onClick={() => archive(name)}>
            Archive
          </Button>
        </div>
      ))}
      <Button variant="outline" onClick={reset} disabled={!archived.length}>
        Restore archived ({archived.length})
      </Button>
      <Toaster toaster={toaster} />
    </div>
  )
}
