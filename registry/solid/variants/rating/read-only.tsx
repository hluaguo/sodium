import { Rating } from "@/components/ui/rating"

function Example() {
  return (
    <div style={{ display: "grid", gap: "0.5rem", "justify-items": "start" }}>
      <span style={{ "font-size": "var(--sd-text-sm)", "font-weight": "500" }}>Average from 1,284 reviews</span>
      <Rating aria-label="Average rating" value={4.5} allowHalf readOnly showScore />
    </div>
  )
}

export { Example }
