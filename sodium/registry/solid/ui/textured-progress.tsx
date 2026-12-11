import { For, onSettled, Show } from "solid-js"
import type { JSX } from "@solidjs/web"
import { Progress, ProgressLabel, ProgressValue } from "@ui-sdk/solid/progress"
import { observeMotion } from "@/lib/sodium-ambient-motion"
import "./textured-progress.css"

export type TexturedProgressProps = {
  value: number
  label: string
  preset?: "bands" | "grain" | "liquid"
  animated?: boolean
  style?: JSX.CSSProperties
}

const bands = [0, 1, 2, 3, 4, 5, 6, 7]

export function TexturedProgress(props: TexturedProgressProps) {
  const value = () => (Number.isFinite(props.value) ? Math.min(100, Math.max(0, props.value)) : 0)
  const preset = () => props.preset ?? "bands"
  const animated = () => props.animated !== false && value() > 0 && value() < 100
  let root!: HTMLDivElement
  onSettled(() => observeMotion(root))

  return (
    <div
      ref={root}
      data-slot="textured-progress"
      data-preset={preset()}
      data-animated={animated() ? "" : undefined}
      data-offscreen=""
      style={props.style}
    >
      <Progress value={value()}>
        <div data-slot="textured-progress-head">
          <ProgressLabel>{props.label}</ProgressLabel>
          <ProgressValue />
        </div>
        <div data-slot="textured-progress-track" aria-hidden="true">
          <Show
            when={preset() === "bands"}
            fallback={
              <>
                <Show when={preset() === "liquid"}>
                  <span data-sd-textured-progress-layer="liquid-back" />
                </Show>
                <span data-sd-textured-progress-layer={preset()}>
                  <Show when={preset() === "grain"}>
                    <span data-sd-textured-progress-head-motion="grain" />
                  </Show>
                </span>
              </>
            }
          >
            <For each={bands}>{(band) => <span data-sd-textured-progress-layer="band" data-band={band} />}</For>
          </Show>
        </div>
      </Progress>
    </div>
  )
}
