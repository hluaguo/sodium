import { useState } from "react"
import { AnimatedNumber } from "@/components/ui/animated-number"
import { Button } from "@/components/ui/button"

function Example() {
  const [stars, setStars] = useState(1284)
  const [starred, setStarred] = useState(false)

  return (
    <Button
      variant="outline"
      aria-label="Star"
      aria-pressed={starred ? "true" : "false"}
      onClick={() => {
        setStars((n) => n + (starred ? -1 : 1))
        setStarred((v) => !v)
      }}
    >
      Star
      <span style={{ color: "var(--sd-muted-fg)" }}>
        <AnimatedNumber label="Stars" value={stars} />
      </span>
    </Button>
  )
}

export { Example }
