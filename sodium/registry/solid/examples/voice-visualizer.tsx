import { createSignal, onSettled } from "solid-js"
import { VoiceVisualizer, type VoiceState } from "@/components/ui/voice-visualizer"
import { syntheticLevels } from "@/lib/sodium-voice-visualizer"

export function Example(props: { state?: VoiceState } = {}) {
  const [levels, setLevels] = createSignal<number[]>([])
  onSettled(() => {
    // Reduced motion holds the bars at one height, so there's nothing to drive.
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const start = performance.now()
    const timer = setInterval(() => setLevels(syntheticLevels(performance.now() - start, 5)), 80)
    return () => clearInterval(timer)
  })
  return <VoiceVisualizer state={props.state ?? "speaking"} levels={levels()} size="lg" />
}
