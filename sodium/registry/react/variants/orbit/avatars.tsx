"use client"
import { Orbit } from "@/components/ui/orbit"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"

const items = ["Ada", "Lin", "Sam", "Jo"].map((label) => ({
  id: label,
  label,
  icon: () => (
    <Avatar size="sm">
      <AvatarFallback>{label.slice(0, 2)}</AvatarFallback>
    </Avatar>
  ),
}))
export function Example() {
  return (
    <div style={{ width: "min(18rem, calc(100vw - 5rem))", maxWidth: "100%" }}>
      <Orbit label="Team orbit" center={() => <strong>Team</strong>} rings={[{ items }]} showControls={false} />
    </div>
  )
}
