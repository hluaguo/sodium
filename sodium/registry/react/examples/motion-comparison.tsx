"use client"
import { MotionComparison, type MotionTrack } from "@/components/ui/motion-comparison"
const tracks: MotionTrack[] = [
  { id: "standard", label: "Standard", curve: [0.32, 0.72, 0, 1] },
  { id: "linear", label: "Linear", curve: [0, 0, 1, 1] },
]
export function Example() {
  return (
    <div style={{ width: "min(100%,38rem)" }}>
      <MotionComparison tracks={tracks} duration={420} />
    </div>
  )
}
