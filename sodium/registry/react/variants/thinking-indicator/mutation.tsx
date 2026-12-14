import { useState, type CSSProperties } from "react"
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
  const [phase, setPhase] = useState<ThinkingPhase>("thinking")
  const [paused, setPaused] = useState(false)
  const [done, setDone] = useState(false)

  return (
    <div
      data-mutation-sample=""
      style={{
        width: "min(100%, 42rem)",
        containerType: "inline-size",
        display: "flex",
        flexWrap: "wrap",
        gap: "clamp(1rem, 5cqi, 2rem)",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        style={
          {
            display: "grid",
            justifyItems: "center",
            gap: "1rem",
            "--sd-thinking-direction": "column",
            "--sd-thinking-orb-size": "clamp(10rem, 55cqi, 15rem)",
            "--sd-thinking-indicator-size": "1.25rem",
          } as CSSProperties
        }
      >
        <ThinkingIndicator variant="mutation" phase={phase} paused={paused} done={done} />
        <div style={{ display: "flex", gap: ".5rem" }}>
          <Button
            size="sm"
            variant="ghost"
            data-sd-thinking-playback=""
            style={{ width: "5.5rem" }}
            onClick={() => setPaused((p) => !p)}
          >
            <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d={paused ? "M4 2.5 13 8l-9 5.5Z" : "M4 3h2.5v10H4zM9.5 3H12v10H9.5z"} />
            </svg>
            {paused ? "Play" : "Pause"}
          </Button>
          <Button size="sm" variant="ghost" style={{ width: "5.5rem" }} onClick={() => setDone((d) => !d)}>
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d={done ? "M2 2v4h4M2 6a6 6 0 1 1 1 6" : "m2.75 8 3.5 3.5 7-7"} />
            </svg>
            {done ? "Restart" : "Finish"}
          </Button>
        </div>
      </div>
      <ToggleGroup
        aria-label="Activity"
        value={[phase]}
        deselectable={false}
        variant="ghost"
        onValueChange={(value) => {
          if (value[0]) {
            setPhase(value[0] as ThinkingPhase)
            setDone(false)
          }
        }}
        style={
          {
            display: "grid",
            width: "min(100%, 22rem)",
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            gap: "clamp(.5rem, 2cqi, .75rem)",
            "--sd-thinking-orb-size": "clamp(1.125rem, 9cqi, 2.25rem)",
            "--sd-thinking-indicator-size": "clamp(.6875rem, 4.5cqi, 1rem)",
          } as CSSProperties
        }
      >
        {phases.map((item) => (
          <Toggle
            key={item}
            value={item}
            aria-label={item[0]!.toUpperCase() + item.slice(1)}
            style={{
              borderRadius: "999px",
              justifyContent: "flex-start",
              paddingInline: "clamp(.25rem, 2cqi, .75rem)",
              height: "clamp(3rem, 18cqi, 3.75rem)",
              background: "color-mix(in oklch, var(--sd-fg) 6%, transparent)",
              borderColor: phase === item ? "var(--sd-border-control)" : "transparent",
            }}
          >
            <span aria-hidden="true" style={{ display: "flex" }}>
              <ThinkingIndicator variant="mutation" phase={item} paused={paused} />
            </span>
          </Toggle>
        ))}
      </ToggleGroup>
    </div>
  )
}

export { Example }
