"use client"
import { useEffect, useState } from "react"
import { DynamicIsland, type DynamicIslandMode } from "@/components/ui/dynamic-island"

export function Example() {
  const [mode, setMode] = useState<DynamicIslandMode>("idle")
  const [seconds, setSeconds] = useState(0)
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    const timer = setInterval(() => {
      if (!paused && (mode === "timer" || mode === "expanded")) setSeconds((value) => value + 1)
    }, 1000)
    return () => clearInterval(timer)
  }, [mode, paused])
  return (
    <div style={{ width: "min(100%, 36rem)" }}>
      <DynamicIsland mode={mode} onModeChange={setMode} seconds={seconds} paused={paused} onPausedChange={setPaused} />
    </div>
  )
}
