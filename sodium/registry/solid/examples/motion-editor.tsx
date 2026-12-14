import { MotionEditor } from "@/components/ui/motion-editor"

export function Example() {
  return (
    <div style={{ width: "min(100%, 23rem)", "min-width": 0 }}>
      <MotionEditor defaultValue={{ duration: 420, curve: [0.32, 0.72, 0, 1] }} />
    </div>
  )
}
