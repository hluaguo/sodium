import { useState, type CSSProperties } from "react"
import { AsciiSharks, type AsciiSharksProps } from "@/components/ui/ascii-sharks"
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger, PopoverClose } from "@/components/ui/popover"
import { PromptComposer } from "@/components/ui/prompt-composer"

type Scene = { count: number; species: NonNullable<AsciiSharksProps["species"]>; speed: number }
const presets: Scene[] = [
  { count: 4, species: "mixed", speed: 1 },
  { count: 2, species: "hammerhead", speed: 0.55 },
  { count: 6, species: "reef", speed: 1.65 },
]
const numbers = ["one", "two", "three", "four", "five", "six"]
function describe(scene: Scene) {
  const kind = scene.species === "mixed" ? "shark" : scene.species === "reef" ? "reef shark" : "hammerhead"
  const speed = scene.speed === 1 ? "steady" : scene.speed < 1 ? "slow" : "fast"
  return [scene.count, speed, kind + (scene.count > 1 ? "s" : "")].join(" ")
}

function readScene(text: string, current: Scene): Scene | undefined {
  const words = text.toLowerCase().split(/[^a-z0-9]+/)
  const count = words.find((word) => numbers.includes(word) || /^\d+$/.test(word))
  const n = count ? Number(count) || numbers.indexOf(count) + 1 : current.count
  const speed = words.find((word) => ["slow", "fast", "steady"].includes(word))
  const species = words.find((word) => ["hammerhead", "hammerheads", "reef", "mixed"].includes(word))
  if (!(count || speed || species) || n < 1 || n > 6) return
  return {
    count: n,
    species: species?.startsWith("hammer")
      ? "hammerhead"
      : species === "reef" || species === "mixed"
        ? species
        : current.species,
    speed: speed === "fast" ? 1.65 : speed === "slow" ? 0.55 : speed ? 1 : current.speed,
  }
}

export function Example() {
  const [scene, setScene] = useState<Scene>(presets[0]!)
  const [history, setHistory] = useState<Scene[]>(presets)
  const [hint, setHint] = useState("")
  const apply = (next: Scene | undefined) => {
    if (!next) {
      setHint("Try 1–6 sharks")
      return
    }
    setScene(next)
    setHint("")
    setHistory((items) => [next, ...items.filter((item) => describe(item) !== describe(next))].slice(0, 5))
  }
  return (
    <div style={{ width: "min(100%, 46rem)", minWidth: 0 }}>
      <AsciiSharks
        count={scene.count}
        speed={scene.speed}
        species={scene.species}
        style={{ "--sd-sharks-height": "clamp(30rem, 74vw, 36rem)" } as CSSProperties}
      >
        <h2
          data-slot="shark-heading"
          style={{
            margin: 0,
            fontWeight: 600,
            fontSize: "clamp(1.5rem, 4vw, 2.25rem)",
            lineHeight: 1.15,
            letterSpacing: "-0.045em",
            textAlign: "center",
          }}
        >
          What swims here?
        </h2>
        <div
          style={
            {
              width: "min(100%, 30rem)",
              minWidth: 0,
              "--sd-surface": "color-mix(in oklch, var(--sd-bg) 92%, transparent)",
              "--sd-radius-xl": "1rem",
              "--sd-control-md": "2rem",
              borderRadius: "1rem",
            } as CSSProperties
          }
        >
          <PromptComposer
            label="Describe the sharks"
            placeholder="Try “two slow sharks”"
            onSubmit={(text) => apply(readScene(text, scene))}
          >
            <Popover>
              <PopoverTrigger
                variant="ghost"
                size="sm"
                aria-label="History"
                title="Scene history"
                style={{ padding: "0 0.25rem", gap: "0.25rem", maxWidth: "100%", color: "var(--sd-muted-fg)" }}
              >
                <svg
                  viewBox="0 0 16 16"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                  aria-hidden="true"
                >
                  <path d="M2 3v4h4M2 7a6 6 0 1 1 1 4M8 5v3l2 1" />
                </svg>
                <span
                  role="status"
                  style={{ whiteSpace: "normal", lineHeight: 1.1, textAlign: "start", textWrap: "balance" }}
                >
                  {hint || describe(scene)}
                </span>
                <svg
                  viewBox="0 0 16 16"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                  aria-hidden="true"
                >
                  <path d="m5 7 3 3 3-3" />
                </svg>
              </PopoverTrigger>
              <PopoverContent>
                <PopoverTitle>Scenes</PopoverTitle>
                {history.map((item) => (
                  <PopoverClose key={describe(item)} variant="ghost" onClick={() => apply(item)}>
                    {describe(item)}
                  </PopoverClose>
                ))}
              </PopoverContent>
            </Popover>
          </PromptComposer>
        </div>
      </AsciiSharks>
    </div>
  )
}
