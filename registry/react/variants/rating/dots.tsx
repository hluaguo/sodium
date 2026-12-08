import { Rating } from "@/components/ui/rating"

function Example() {
  return (
    <div style={{ display: "grid", gap: "0.75rem", justifyItems: "start" }}>
      <span style={{ fontSize: "var(--sd-text-sm)", fontWeight: "500" }}>Difficulty</span>
      <Rating aria-label="Difficulty" shape="dot" defaultValue={3} max={5} showScore />
    </div>
  )
}

export { Example }
