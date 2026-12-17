import { DogEarBookmark } from "@/components/ui/dog-ear-bookmark"

const waves = Array.from({ length: 48 }, (_, index) => {
  const t = index / 47
  return `M-8 ${200 + 96 * t} C102 ${4 + 250 * t} 173 ${394 - 285 * t} 288 ${196 + 48 * t}
    S484 ${48 + 236 * t} 584 ${164 + 32 * t}`
})

export function Example() {
  return (
    <DogEarBookmark
      aria-label="Bookmark Harmonics"
      style={{
        width: "min(100%, 40rem)",
        margin: "auto",
        containerType: "inline-size",
        "--sd-dog-ear-size": "clamp(3rem, 14cqi, 4.5rem)",
      }}
    >
      <div style={{ position: "relative" }}>
        <div style={{ position: "absolute", top: "9%", left: "5.5%", display: "grid", gap: "0.25rem" }}>
          <span style={{ font: "clamp(0.625rem, 2.5cqi, 1rem)/1.25 var(--sd-font-mono)", letterSpacing: "0.08em" }}>
            SOUND STUDY / 01
          </span>
          <strong style={{ font: "600 8cqi/1 var(--sd-font)", letterSpacing: "-0.045em" }}>Harmonics</strong>
        </div>
        <svg viewBox="0 0 576 324" aria-hidden="true" style={{ display: "block", width: "100%" }}>
          <g fill="none" stroke="currentColor" strokeWidth="1.5">
            {waves.map((d) => (
              <path key={d} d={d} />
            ))}
          </g>
        </svg>
      </div>
    </DogEarBookmark>
  )
}
