import { Rating } from "@/components/ui/rating"

function Example() {
  return (
    <div style={{ display: "grid", gap: "0.75rem", "justify-items": "start" }}>
      <span style={{ "font-size": "var(--sd-text-sm)", "font-weight": "500" }}>Difficulty</span>
      <Rating aria-label="Difficulty" shape="dot" defaultValue={3} max={5} showScore />
    </div>
  )
}

export { Example }
