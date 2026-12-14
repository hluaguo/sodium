import { createSignal, For } from "solid-js"
import { Button } from "@/components/ui/button"
import { ThinkingIndicator, type ThinkingPhase } from "@/components/ui/thinking-indicator"
import { Toggle, ToggleGroup } from "@/components/ui/toggle"

const phases: ThinkingPhase[] = [
  "thinking",
  "composing",
  "planning",
  "connecting",
  "listening",
  "searching",
  "working",
  "solving",
]

function Example() {
  const [phase, setPhase] = createSignal<ThinkingPhase>("thinking")
  const [paused, setPaused] = createSignal(false)
  const [done, setDone] = createSignal(false)

  return (
    <div
      data-mutation-sample=""
      style={{
        width: "min(100%, 42rem)",
        "container-type": "inline-size",
        display: "flex",
        "flex-wrap": "wrap",
        gap: "clamp(1rem, 5cqi, 2rem)",
        "align-items": "center",
        "justify-content": "center",
      }}
    >
      <div
        style={{
          display: "grid",
          "justify-items": "center",
          gap: "1rem",
          "--sd-thinking-direction": "column",
          "--sd-thinking-orb-size": "clamp(10rem, 55cqi, 15rem)",
          "--sd-thinking-indicator-size": "1.25rem",
        }}
      >
        <ThinkingIndicator variant="mutation" phase={phase()} paused={paused()} done={done()} />
        <div style={{ display: "flex", gap: ".5rem" }}>
          <Button
            size="sm"
            variant="ghost"
            data-sd-thinking-playback=""
            style={{ width: "5.5rem" }}
            onClick={() => setPaused((p) => !p)}
          >
            <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d={paused() ? "M4 2.5 13 8l-9 5.5Z" : "M4 3h2.5v10H4zM9.5 3H12v10H9.5z"} />
            </svg>
            {paused() ? "Play" : "Pause"}
          </Button>
          <Button size="sm" variant="ghost" style={{ width: "5.5rem" }} onClick={() => setDone((d) => !d)}>
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d={done() ? "M2 2v4h4M2 6a6 6 0 1 1 1 6" : "m2.75 8 3.5 3.5 7-7"} />
            </svg>
            {done() ? "Restart" : "Finish"}
          </Button>
        </div>
      </div>
      <ToggleGroup
        aria-label="Activity"
        value={[phase()]}
        deselectable={false}
        variant="ghost"
        onValueChange={(value) => {
          if (value[0]) {
            setPhase(value[0] as ThinkingPhase)
            setDone(false)
          }
        }}
        style={{
          display: "grid",
          width: "min(100%, 22rem)",
          "grid-template-columns": "repeat(2, minmax(0, 1fr))",
          gap: "clamp(.5rem, 2cqi, .75rem)",
          "--sd-thinking-orb-size": "clamp(1.125rem, 9cqi, 2.25rem)",
          "--sd-thinking-indicator-size": "clamp(.6875rem, 4.5cqi, 1rem)",
        }}
      >
        <For each={phases}>
          {(item) => (
            <Toggle
              value={item}
              aria-label={item[0]!.toUpperCase() + item.slice(1)}
              style={{
                "border-radius": "999px",
                "justify-content": "flex-start",
                "padding-inline": "clamp(.25rem, 2cqi, .75rem)",
                height: "clamp(3rem, 18cqi, 3.75rem)",
                background: "color-mix(in oklch, var(--sd-fg) 6%, transparent)",
                "border-color": phase() === item ? "var(--sd-border-control)" : "transparent",
              }}
            >
              <span aria-hidden="true" style={{ display: "flex" }}>
                <ThinkingIndicator variant="mutation" phase={item} paused={paused()} />
              </span>
            </Toggle>
          )}
        </For>
      </ToggleGroup>
    </div>
  )
}

export { Example }
