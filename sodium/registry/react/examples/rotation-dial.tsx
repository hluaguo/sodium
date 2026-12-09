"use client"
import { RotationDial } from "@/components/ui/rotation-dial"

export function Example(props: { disabled?: boolean }) {
  return (
    <div style={{ display: "grid", gap: "0.75rem", placeItems: "center" }}>
      <RotationDial label="Artwork rotation" defaultValue={180} disabled={props.disabled} />
      <span>Artwork rotation</span>
    </div>
  )
}
