import { Rating } from "@/components/ui/rating"

function Example() {
  return (
    <div style={{ display: "grid", gap: "0.5rem", justifyItems: "start" }}>
      <span style={{ fontSize: "var(--sd-text-sm)", fontWeight: "500" }}>Average from 1,284 reviews</span>
      <Rating aria-label="Average rating" value={4.5} allowHalf readOnly showScore />
    </div>
  )
}

export { Example }
