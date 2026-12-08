import { createSignal, onSettled } from "solid-js"
import { Progress } from "@/components/ui/progress"

function Example() {
  const [value, setValue] = createSignal(12)

  onSettled(() => {
    const timer = setInterval(() => setValue((v) => (v >= 100 ? 0 : Math.min(100, v + 7))), 600)
    return () => clearInterval(timer)
  })

  return (
    <div style={{ display: "grid", gap: "1.5rem", width: "min(100%, 20rem)" }}>
      <Progress label="Uploading assets" value={value()} showValue />
      <Progress label="Waiting for build" value={null} />
    </div>
  )
}

export { Example }
