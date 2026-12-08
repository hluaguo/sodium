import { createSignal, createEffect } from "solid-js"
import { DynamicIsland, type DynamicIslandMode } from "@/components/ui/dynamic-island"

export function Example() {
  const [mode, setMode] = createSignal<DynamicIslandMode>("idle")
  const [seconds, setSeconds] = createSignal(0)
  const [paused, setPaused] = createSignal(false)
  createEffect(
    () => !paused() && (mode() === "timer" || mode() === "expanded"),
    (running) => {
      if (!running) return
      const timer = setInterval(() => {
        setSeconds((value) => value + 1)
      }, 1000)
      return () => clearInterval(timer)
    },
  )
  return (
    <div style={{ width: "min(100%, 36rem)" }}>
      <DynamicIsland
        mode={mode()}
        onModeChange={setMode}
        seconds={seconds()}
        paused={paused()}
        onPausedChange={setPaused}
      />
    </div>
  )
}
