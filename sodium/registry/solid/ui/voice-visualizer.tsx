import { For } from "solid-js"
import type { JSX } from "@solidjs/web"
import { barDistances, fitLevels, VOICE_STATE_LABELS, type VoiceState } from "@/lib/sodium-voice-visualizer"
import "./voice-visualizer.css"

export type { VoiceState }

export type VoiceVisualizerProps = {
  state?: VoiceState
  levels?: readonly number[]
  bars?: number
  size?: "sm" | "md" | "lg"
  label?: string
}

export function VoiceVisualizer(props: VoiceVisualizerProps) {
  const count = () => Math.max(1, Math.round(props.bars ?? 5))
  const state = () => props.state ?? "listening"
  const distances = () => barDistances(count())
  const levels = () => fitLevels(props.levels, count())
  const centre = () => Math.max(...distances())
  return (
    <div data-slot="voice-visualizer" data-state={state()} data-size={props.size ?? "md"} role="status">
      <span data-sd-voice-readable="">{`${props.label ?? "Agent"} ${VOICE_STATE_LABELS[state()]}`}</span>
      <For each={distances()} keyed={false}>
        {(distance, index) => (
          <span
            data-sd-voice-bar=""
            data-centre={distance() === centre() ? "" : undefined}
            aria-hidden="true"
            style={
              {
                "--sd-voice-edge": String(distance()),
                "--sd-voice-level": (levels()[index] ?? 0).toFixed(3),
              } as JSX.CSSProperties
            }
          >
            <span data-sd-voice-body="" />
          </span>
        )}
      </For>
    </div>
  )
}
