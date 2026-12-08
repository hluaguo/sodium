"use client"

import { Rating } from "@/components/ui/rating"

export function Example(props: { size?: "sm" | "md" | "lg"; shape?: "star" | "dot"; allowHalf?: boolean } = {}) {
  return (
    <div style={{ display: "grid", gap: "0.75rem", justifyItems: "start" }}>
      <span style={{ fontSize: "var(--sd-text-sm)", fontWeight: "500" }}>Rate your experience</span>
      <Rating
        aria-label="Experience"
        defaultValue={4}
        max={5}
        size={props.size}
        shape={props.shape}
        allowHalf={props.allowHalf ?? true}
        showScore
      />
    </div>
  )
}
