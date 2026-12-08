import { Rating } from "@/components/ui/rating"

function Example() {
  return (
    <div style={{ display: "grid", gap: "0.75rem", "justify-items": "start" }}>
      <Rating aria-label="Small rating" size="sm" defaultValue={4} />
      <Rating aria-label="Medium rating" size="md" defaultValue={4} />
      <Rating aria-label="Large rating" size="lg" defaultValue={4} />
    </div>
  )
}

export { Example }
