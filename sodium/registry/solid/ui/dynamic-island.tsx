import { createMemo, createSignal, For, Show } from "solid-js"
import { Button } from "./button"
import { Toggle } from "./toggle"
import { formatIslandTime, islandModes, type DynamicIslandMode } from "@/lib/sodium-dynamic-island"
import "./dynamic-island.css"

export type { DynamicIslandMode } from "@/lib/sodium-dynamic-island"
export type DynamicIslandProps = {
  mode?: DynamicIslandMode
  defaultMode?: DynamicIslandMode
  onModeChange?: (mode: DynamicIslandMode) => void
  seconds?: number
  paused?: boolean
  defaultPaused?: boolean
  onPausedChange?: (paused: boolean) => void
  activityLabel?: string
  onDismiss?: () => void
  showModes?: boolean
}

export function DynamicIsland(props: DynamicIslandProps) {
  const [internalMode, setInternalMode] = createSignal<DynamicIslandMode>()
  const [internalPaused, setInternalPaused] = createSignal<boolean>()
  const mode = createMemo(() => props.mode ?? internalMode() ?? props.defaultMode ?? "idle")
  const paused = createMemo(() => props.paused ?? internalPaused() ?? props.defaultPaused ?? false)
  const changeMode = (next: DynamicIslandMode) => {
    if (props.mode === undefined) setInternalMode(next)
    props.onModeChange?.(next)
  }
  const changePaused = (next: boolean) => {
    if (props.paused === undefined) setInternalPaused(next)
    props.onPausedChange?.(next)
  }
  return (
    <section
      data-slot="dynamic-island"
      data-sodium-block=""
      data-state={mode()}
      data-paused={paused() ? "" : undefined}
      aria-label="Live status"
    >
      <Show when={props.showModes !== false}>
        <div data-sd-island-modes="" role="group" aria-label="Status mode">
          <For each={islandModes}>
            {(entry) => (
              <Toggle size="sm" pressed={mode() === entry} onPressedChange={() => changeMode(entry)}>
                {entry[0].toUpperCase() + entry.slice(1)}
              </Toggle>
            )}
          </For>
        </div>
      </Show>
      <div data-sd-island-stage="">
        <div data-sd-island-shell="">
          <div data-sd-island-surface="" aria-hidden="true">
            <i data-piece="center" />
            <i data-piece="top" />
            <i data-piece="bottom" />
            <i data-piece="left" />
            <i data-piece="right" />
            <i data-piece="top-left" />
            <i data-piece="top-right" />
            <i data-piece="bottom-left" />
            <i data-piece="bottom-right" />
          </div>
          <div data-sd-island-content="">
            <div data-sd-island-readout="">
              <span data-sd-island-indicator="" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <span data-sd-island-label="">
                {mode() === "idle"
                  ? "Standby"
                  : mode() === "activity"
                    ? (props.activityLabel ?? "Syncing")
                    : paused()
                      ? "Paused"
                      : "Session"}
              </span>
              <Show when={mode() === "timer" || mode() === "expanded"}>
                <span data-sd-island-time="">{formatIslandTime(props.seconds ?? 0)}</span>
              </Show>
            </div>
            <div
              data-sd-island-actions=""
              inert={mode() !== "expanded"}
              aria-hidden={mode() === "expanded" ? undefined : "true"}
            >
              <Button size="sm" variant="secondary" onClick={() => changePaused(!paused())}>
                {paused() ? "Resume" : "Pause"}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  changeMode("idle")
                  props.onDismiss?.()
                }}
              >
                Dismiss
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
