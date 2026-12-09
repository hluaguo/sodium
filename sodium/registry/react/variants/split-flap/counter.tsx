"use client"
import { SplitFlap } from "@/components/ui/split-flap"

export function Example() {
  return (
    <div style={{ width: "min(36rem, calc(100vw - 5rem))", maxWidth: "100%" }}>
      <SplitFlap
        label="Elapsed time"
        controlLabel="counter"
        messages={["00:42:17", "00:42:18", "00:42:19"]}
        columns={8}
      />
    </div>
  )
}
