import { createSignal, For } from "solid-js"
import { AsciiCranes, type AsciiCranesProps } from "@/components/ui/ascii-cranes"
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger, PopoverClose } from "@/components/ui/popover"
import { PromptComposer } from "@/components/ui/prompt-composer"

type Scene = { count: number; direction: NonNullable<AsciiCranesProps["direction"]>; speed: number }
const presets: Scene[] = [
  { count: 4, direction: "mixed", speed: 1 },
  { count: 2, direction: "left", speed: 0.55 },
  { count: 6, direction: "right", speed: 1.65 },
]
const numbers = ["one", "two", "three", "four", "five", "six"]
function describe(scene: Scene) {
  const speed = scene.speed === 1 ? "steady" : scene.speed < 1 ? "slow" : "fast"
  const flock = [scene.count, speed, scene.count === 1 ? "crane" : "cranes"].join(" ")
  return scene.direction === "mixed" ? flock : flock + " " + scene.direction
}

function readScene(text: string, current: Scene): Scene | undefined {
  const words = text.toLowerCase().split(/[^a-z0-9]+/)
  const count = words.find((word) => numbers.includes(word) || /^\d+$/.test(word))
  const n = count ? Number(count) || numbers.indexOf(count) + 1 : current.count
  const speed = words.find((word) => ["slow", "fast", "steady"].includes(word))
  const direction = words.find((word) => word === "left" || word === "right" || word === "mixed")
  if (!(count || speed || direction) || n < 1 || n > 6) return
  return {
    count: n,
    direction: direction ?? current.direction,
    speed: speed === "fast" ? 1.65 : speed === "slow" ? 0.55 : speed ? 1 : current.speed,
  }
}

export function Example() {
  const [scene, setScene] = createSignal<Scene>(presets[0]!)
  const [history, setHistory] = createSignal<Scene[]>(presets)
  const [hint, setHint] = createSignal("")
  const apply = (next: Scene | undefined) => {
    if (!next) {
      setHint("Try 1–6 cranes")
      return
    }
    setScene(next)
    setHint("")
    setHistory((items) => [next, ...items.filter((item) => describe(item) !== describe(next))].slice(0, 5))
  }
  return (
    <div style={{ width: "min(100%, 46rem)", "min-width": 0 }}>
      <AsciiCranes
        count={scene().count}
        speed={scene().speed}
        direction={scene().direction}
        style={{ "--sd-cranes-height": "clamp(30rem, 74vw, 36rem)" }}
      >
        <h2
          data-slot="crane-heading"
          style={{
            margin: 0,
            "font-weight": 600,
            "font-size": "clamp(1.5rem, 4vw, 2.25rem)",
            "line-height": 1.15,
            "letter-spacing": "-0.045em",
            "text-align": "center",
          }}
        >
          What takes flight?
        </h2>
        <div
          style={{
            width: "min(100%, 30rem)",
            "min-width": 0,
            "--sd-surface": "color-mix(in oklch, var(--sd-bg) 92%, transparent)",
            "--sd-radius-xl": "1rem",
            "--sd-control-md": "2rem",
            "border-radius": "1rem",
          }}
        >
          <PromptComposer
            label="Describe the flock"
            placeholder="Try “two slow cranes”"
            onSubmit={(text) => apply(readScene(text, scene()))}
          >
            <Popover>
              <PopoverTrigger
                variant="ghost"
                size="sm"
                aria-label="History"
                title="Scene history"
                style={{ padding: "0 0.25rem", gap: "0.25rem", "max-width": "100%", color: "var(--sd-muted-fg)" }}
              >
                <svg
                  viewBox="0 0 16 16"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  fill="none"
                  aria-hidden="true"
                >
                  <path d="M2 3v4h4M2 7a6 6 0 1 1 1 4M8 5v3l2 1" />
                </svg>
                <span
                  role="status"
                  style={{ "white-space": "normal", "line-height": 1.1, "text-align": "start", "text-wrap": "balance" }}
                >
                  {hint() || describe(scene())}
                </span>
                <svg
                  viewBox="0 0 16 16"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  fill="none"
                  aria-hidden="true"
                >
                  <path d="m5 7 3 3 3-3" />
                </svg>
              </PopoverTrigger>
              <PopoverContent>
                <PopoverTitle>Scenes</PopoverTitle>
                <For each={history()}>
                  {(item) => (
                    <PopoverClose variant="ghost" onClick={() => apply(item)}>
                      {describe(item)}
                    </PopoverClose>
                  )}
                </For>
              </PopoverContent>
            </Popover>
          </PromptComposer>
        </div>
      </AsciiCranes>
    </div>
  )
}
